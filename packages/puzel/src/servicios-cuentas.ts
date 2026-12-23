/**
 * Las cuentas de servicios (Vercel, Supabase…) que la persona conecta en «Conectar». Puede haber varias por servicio,
 * cada una con su apodo («trabajo», «personal»). La sesión de cada cuenta se guarda en este computador, en
 * <raíz>/.puzel/servicios/cuentas.json (solo tu usuario la lee: 0600), nunca dentro de una app. La IA no la ve: usa los
 * servicios por el puente de Puzel (puente-servicios.ts), que pone la sesión por detrás.
 *
 * Entrar es el inicio de sesión oficial de cada servicio (OAuth del MCP remoto, con el cliente de
 * @modelcontextprotocol/sdk): descubrimiento, registro del cliente, PKCE y vuelta a un puerto de 127.0.0.1 que se abre
 * para una sola entrada. Las cuentas personales («correo», «notion») son cuentas más, pero cada app parte sin
 * acceso: el correo entra con una contraseña de aplicación (correo.ts) y Notion por su MCP oficial. En las demás, cada app elige qué cuenta de cada servicio usa, o ninguna (<raíz>/.puzel/servicios/apps/<id>.json).
 */
import { randomBytes } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { dirname, join } from 'node:path'
import { datosCorreo, FallaCorreo, probarCorreo, type DatosCorreo, type OpcionesCorreo } from './correo'
import { CRM, clienteCrm, esCrm, HUBSPOT, PUERTO_VUELTA, SALESFORCE, VUELTA_CRM } from './crm'
import { datosOdoo, FallaOdoo, probarOdoo, type DatosOdoo } from './odoo-lee'
import { t as tr } from './idioma'
import { auth, discoverOAuthServerInfo, UnauthorizedError, type OAuthClientProvider, type OAuthDiscoveryState } from '@modelcontextprotocol/sdk/client/auth.js'
import type { OAuthClientInformationMixed, OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js'

export interface Servidor { nombre: string; url: string }
/** Lo que se guarda de cada cuenta. Los pases (tokens) nunca salen de este archivo ni se anotan en registros. */
export interface Cuenta {
  id: string
  servicio: string
  apodo: string
  /** el apodo en minúsculas y sin espacios: va en el nombre de las herramientas (vercel_trabajo__…) */
  clave: string
  url: string
  creada: string
  redirect: string
  cliente?: OAuthClientInformationMixed
  tokens?: OAuthTokens
  /** cuándo vence el pase, en milisegundos */
  vence?: number
  descubrimiento?: OAuthDiscoveryState
  /** el servicio ya no acepta la sesión: hay que entrar de nuevo */
  falta?: boolean
  /** solo en las de correo: servidores y contraseña de aplicación */
  correo?: DatosCorreo
  /** solo en las de Odoo: su dirección y la clave API */
  odoo?: DatosOdoo
}
/** Lo que ve la pantalla: sin pases. */
export interface CuentaVisible { id: string; servicio: string; apodo: string; clave: string; creada: string; falta: boolean }
export type Eleccion = string | 'ninguna'
/** El correo de la persona, entre los servicios. */
export const CORREO = 'correo'
export const NOTION = 'notion'
export const ODOO = 'odoo'
/** Las cuentas con cosas de la persona: cada app parte sin acceso, leer pide permiso y deja la app con cuidado. */
export const PERSONALES: ReadonlySet<string> = new Set([CORREO, NOTION, HUBSPOT, SALESFORCE, ODOO])
/** El MCP oficial de Notion: registro automático, PKCE y revocación (developers.notion.com/guides/mcp/build-mcp-client, 23-dic-2026). */
const SERVIDOR_NOTION: Servidor = { nombre: 'Notion', url: 'https://mcp.notion.com/mcp' }

const NINGUNA = 'ninguna'
const ESPERA_ENTRADA = 10 * 60_000
const EXTRA_RENOVAR = 60_000

/** Los servicios que se conectan con un botón: MCP remoto con inicio de sesión OAuth (data/infra/mcp.yml). */
export async function servidoresConOAuth(): Promise<Record<string, Servidor>> {
  const { loadInfraData } = await import('./infra')
  const deInfra = Object.fromEntries(
    Object.entries(loadInfraData().mcp)
      .filter(([, m]) => m.tipo === 'remote' && m.auth === 'OAuth' && !!m.url)
      .map(([id, m]) => [id, { nombre: m.nombre.replace(/\s*\(.*\)$/, ''), url: m.url! }]),
  )
  return { ...deInfra, [NOTION]: SERVIDOR_NOTION, ...Object.fromEntries(Object.entries(CRM).map(([id, c]) => [id, { nombre: c.nombre, url: c.url }])) }
}

export const claveDe = (apodo: string) =>
  apodo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'cuenta'

/** Una carpeta de Puzel que no sea un enlace (nadie la puede desviar a otro lado). */
export function carpetaSegura(d: string) {
  mkdirSync(d, { recursive: true, mode: 0o700 })
  if (lstatSync(d).isSymbolicLink()) throw new Error(tr('servicios-gasto.cuentas.carpeta_no_es_de_fiar'))
}
/** Escribe sin seguir enlaces: un archivo nuevo (0600) que después toma el lugar del anterior. */
export function escribirSeguro(f: string, texto: string) {
  for (let d = dirname(f), i = 0; i < 3; d = dirname(d), i++) if (existsSync(d) && lstatSync(d).isSymbolicLink()) throw new Error(tr('servicios-gasto.cuentas.carpeta_no_es_de_fiar'))
  carpetaSegura(dirname(f))
  const tmp = `${f}.${randomBytes(6).toString('hex')}.tmp`
  writeFileSync(tmp, texto, { mode: 0o600, flag: 'wx' })
  renameSync(tmp, f)
}

interface Entrada {
  servicio: string
  apodo: string
  /** si es para volver a entrar con una cuenta que ya existe */
  de?: string
  estado: string
  verificador: string
  borrador: Cuenta
  url: string
  srv: Server
  fin: 'esperando' | 'listo' | 'fallo'
  problema: string
  cuenta?: string
  reloj: NodeJS.Timeout
  /** a dónde vuelve el navegador */
  camino: string
  canjeando?: boolean
  /** cambia el código por la sesión, y la deja en el borrador */
  canjear: (codigo: string) => Promise<void>
}

export class CuentasServicios {
  readonly carpeta: string
  private entradas = new Map<string, Entrada>()
  /** pases que se están renovando: dos a la vez con el mismo pase de renovar harían que el servicio cierre la sesión */
  private renovando = new Map<string, Promise<Cuenta>>()
  constructor(
    readonly raiz: string,
    private readonly o: { servidores?: Record<string, Servidor>; fetchFn?: typeof fetch; /** solo para las pruebas */ correo?: OpcionesCorreo } = {},
  ) {
    this.carpeta = join(raiz, '.puzel', 'servicios')
  }
  async servidores(): Promise<Record<string, Servidor>> {
    return this.o.servidores ?? servidoresConOAuth()
  }
  private get archivo() {
    return join(this.carpeta, 'cuentas.json')
  }
  private leer(): Cuenta[] {
    try {
      if (lstatSync(this.archivo).isSymbolicLink()) return []
      const x = JSON.parse(readFileSync(this.archivo, 'utf8'))
      return Array.isArray(x?.cuentas) ? x.cuentas : []
    } catch {
      return []
    }
  }
  private escribir(c: Cuenta[]) {
    escribirSeguro(this.archivo, JSON.stringify({ cuentas: c }))
  }
  private cambiar(id: string, f: (c: Cuenta) => void) {
    const todas = this.leer()
    const c = todas.find((x) => x.id === id)
    if (!c) return
    f(c)
    this.escribir(todas)
  }
  /** Solo para el puente, de este lado: con pases. */
  cuenta(id: string): Cuenta | undefined {
    return this.leer().find((c) => c.id === id)
  }
  lista(): CuentaVisible[] {
    return this.leer().map((c) => ({ id: c.id, servicio: c.servicio, apodo: c.apodo, clave: c.clave, creada: c.creada, falta: !!c.falta || !(c.servicio === CORREO ? c.correo : c.servicio === ODOO ? c.odoo : c.tokens) }))
  }

  // ---------- el correo de la persona ----------

  get opcionesCorreo(): OpcionesCorreo {
    return this.o.correo ?? {}
  }
  /** Prueba la cuenta y, solo si entra a leer y a enviar, la guarda. Con una dirección que ya estaba, la reemplaza. */
  async conectarCorreo(x: Record<string, unknown>): Promise<CuentaVisible> {
    const correo = await probarCorreo(datosCorreo(x), this.opcionesCorreo)
    const todas = this.leer()
    const igual = (c: Cuenta) => c.servicio === CORREO && c.apodo.toLowerCase() === correo.direccion.toLowerCase()
    const vieja = todas.find(igual)
    const clave = vieja?.clave ?? this.claveLibre(CORREO, correo.direccion)
    const c: Cuenta = { id: vieja?.id ?? `c${randomBytes(6).toString('hex')}`, servicio: CORREO, apodo: correo.direccion, clave, url: '', redirect: '', creada: vieja?.creada ?? new Date().toISOString(), correo }
    this.escribir([...todas.filter((y) => !igual(y)), c])
    return this.lista().find((y) => y.id === c.id)!
  }
  /** Vuelve a probar una cuenta guardada. Si ya no acepta la contraseña, queda como «falta entrar». */
  async probarCorreo(id: string): Promise<void> {
    const c = this.cuenta(id)
    if (!c?.correo) throw new Error(tr('servicios-gasto.cuentas.no_encuentro_cuenta'))
    try {
      await probarCorreo(c.correo, this.opcionesCorreo)
      this.cambiar(id, (y) => (y.falta = false))
    } catch (e) {
      if (e instanceof FallaCorreo && e.que === 'clave') this.cambiar(id, (y) => (y.falta = true))
      throw e
    }
  }
  /** Las cuentas personales y qué apps pueden usar cada una. */
  personales(): (CuentaVisible & { apps: string[] })[] {
    const usan = this.appsConEleccion().map((app) => [app, this.elegidas(app)] as const)
    return this.lista().filter((c) => PERSONALES.has(c.servicio)).map((c) => ({ ...c, apps: usan.filter(([, el]) => el[c.servicio] === c.id).map(([app]) => app) }))
  }
  correos() {
    return this.personales().filter((c) => c.servicio === CORREO)
  }
  /** Las cuentas personales que usa una app (y que no piden entrar de nuevo). */
  personalesDe(app: string): CuentaVisible[] {
    return Object.values(this.usadas(app)).filter((c): c is CuentaVisible => !!c && PERSONALES.has(c.servicio) && !c.falta)
  }

  private claveLibre(servicio: string, apodo: string) {
    // dos direcciones parecidas no pueden quedar con el mismo nombre de herramientas
    const usadas = new Set(this.leer().filter((c) => c.servicio === servicio).map((c) => c.clave))
    let clave = claveDe(apodo)
    for (let n = 2; usadas.has(clave); n++) clave = `${claveDe(apodo).slice(0, 17)}${n}`
    return clave
  }
  /** Prueba una cuenta personal sin leer nada de ella. */
  async probar(id: string): Promise<void> {
    const c = this.cuenta(id)
    if (c?.odoo) return this.probarOdoo(id)
    if (c?.tokens) return void (await this.vigente(id, true).catch(() => Promise.reject(new Problema(tr('servicios-gasto.cuentas.hay_que_entrar_de_nuevo')))))
    return this.probarCorreo(id)
  }

  // ---------- el Odoo de la persona ----------

  get pedirOdoo(): typeof fetch {
    return this.o.fetchFn ?? fetch
  }
  /** Prueba la clave y, solo si entra, guarda la cuenta. Con `de`, cambia la clave de una que ya estaba. */
  async conectarOdoo(x: Record<string, unknown>): Promise<CuentaVisible> {
    const vieja = x.de ? this.cuenta(String(x.de)) : undefined
    if (x.de && !vieja?.odoo) throw new Error(tr('servicios-gasto.cuentas.no_encuentro_cuenta'))
    const odoo = await probarOdoo(datosOdoo(x, vieja?.odoo), this.pedirOdoo)
    const apodo = new URL(odoo.url).host + (odoo.base ? ` · ${odoo.base}` : '')
    const todas = this.leer()
    const igual = (c: Cuenta) => c.servicio === ODOO && (c.id === vieja?.id || c.apodo === apodo)
    const antes = todas.find(igual)
    const c: Cuenta = { id: antes?.id ?? `c${randomBytes(6).toString('hex')}`, servicio: ODOO, apodo, clave: antes?.clave ?? this.claveLibre(ODOO, apodo), url: '', redirect: '', creada: antes?.creada ?? new Date().toISOString(), odoo }
    this.escribir([...todas.filter((y) => !igual(y)), c])
    return this.lista().find((y) => y.id === c.id)!
  }
  private async probarOdoo(id: string): Promise<void> {
    try {
      await probarOdoo(this.cuenta(id)!.odoo!, this.pedirOdoo)
      this.cambiar(id, (y) => (y.falta = false))
    } catch (e) {
      if (e instanceof FallaOdoo && e.clave) this.vencida(id)
      throw e
    }
  }
  /** El servicio ya no la acepta: la pantalla pide entrar de nuevo. */
  vencida(id: string) {
    this.cambiar(id, (y) => (y.falta = true))
  }

  // ---------- entrar ----------

  /** Abre el puerto de vuelta y devuelve la dirección del inicio de sesión oficial, para abrirla en el navegador. */
  async conectar(servicio: string, apodoPedido: string, de?: string, cliente?: unknown): Promise<{ espera: string; url: string }> {
    const s = (await this.servidores())[servicio]
    if (!s) throw new Error(tr('servicios-gasto.cuentas.servicio_no_conectable'))
    const vieja = de ? this.cuenta(de) : undefined
    if (de && (!vieja || vieja.servicio !== servicio)) throw new Error(tr('servicios-gasto.cuentas.no_encuentro_cuenta'))
    const apodo = (vieja?.apodo ?? apodoPedido).trim().replace(/\s+/g, ' ').slice(0, 30)
    if (!apodo) throw new Error(tr('servicios-gasto.cuentas.pon_apodo'))
    // el nombre entero de una herramienta tiene tope (64 letras), y las de Notion son largas
    const clave = vieja?.clave ?? claveDe(apodo).slice(0, servicio === NOTION || esCrm(servicio) ? 12 : undefined)
    if (!vieja && this.leer().some((c) => c.servicio === servicio && c.clave === clave)) throw new Error(tr('servicios-gasto.cuentas.ya_tienes_cuenta', { servicio: s.nombre }))
    // un CRM ya tiene a Puzel registrado por la persona. En los demás, cada entrada registra un cliente nuevo: el puerto de vuelta cambia cada vez
    const registro = esCrm(servicio) ? clienteCrm(servicio, cliente, vieja?.cliente) : undefined
    const e = await this.abrirVuelta({ servicio, apodo, ...(de ? { de } : {}) }, '/listo', s.url, registro ? PUERTO_VUELTA : 0)
    const { borrador, estado } = e
    if (registro) borrador.cliente = registro
    borrador.clave = clave
    e.canjear = async (code) => {
      const r = await auth(this.proveedor(borrador, { entrada: e }), { serverUrl: s.url, authorizationCode: code, ...(this.o.fetchFn ? { fetchFn: this.o.fetchFn } : {}) })
      if (r !== 'AUTHORIZED' || !borrador.tokens) throw new Error(tr('servicios-gasto.cuentas.servicio_no_entrego_sesion'))
    }
    try {
      const r = await auth(this.proveedor(borrador, { entrada: e }), { serverUrl: s.url, ...(this.o.fetchFn ? { fetchFn: this.o.fetchFn } : {}) })
      if (r !== 'REDIRECT' || !e.url) throw new Error(tr('servicios-gasto.cuentas.servicio_no_ofrecio_entrada'))
    } catch (x) {
      this.cerrarEntrada(estado, 'fallo', '')
      this.entradas.delete(estado)
      throw new Error(tr('servicios-gasto.cuentas.no_pude_empezar', { servicio: s.nombre, error: limpiarError(x) }))
    }
    return { espera: estado, url: e.url }
  }
  /** Abre un puerto de este computador para una sola vuelta del navegador. */
  private async abrirVuelta(x: { servicio: string; apodo: string; de?: string }, camino: string, url: string, puerto = 0): Promise<Entrada> {
    const vieja = x.de ? this.cuenta(x.de) : undefined
    const estado = randomBytes(24).toString('base64url')
    // en el puerto fijo cabe una sola: la que quedó a medias se cierra
    if (puerto) for (const [k, y] of this.entradas) if (y.fin === 'esperando' && y.borrador.redirect === VUELTA_CRM) this.cerrarEntrada(k, 'fallo', tr('cuentas.crm.otra_entrada'))
    const srv = createServer()
    await new Promise<void>((ok, no) => srv.once('error', (e: NodeJS.ErrnoException) => no(e.code === 'EADDRINUSE' ? new Error(tr('cuentas.crm.puerto_ocupado', { puerto })) : e)).listen(puerto, '127.0.0.1', ok))
    const redirect = puerto ? VUELTA_CRM : `http://127.0.0.1:${(srv.address() as AddressInfo).port}${camino === '/' ? '' : camino}`
    const borrador: Cuenta = { id: vieja?.id ?? `c${randomBytes(6).toString('hex')}`, servicio: x.servicio, apodo: x.apodo, clave: vieja?.clave ?? claveDe(x.apodo), url, creada: vieja?.creada ?? new Date().toISOString(), redirect }
    const e: Entrada = { ...x, estado, verificador: '', borrador, url: '', srv, fin: 'esperando', problema: '', camino, canjear: async () => {}, reloj: setTimeout(() => this.cerrarEntrada(estado, 'fallo', tr('servicios-gasto.cuentas.paso_mucho_rato')), ESPERA_ENTRADA) }
    this.entradas.set(estado, e)
    srv.on('request', (req, res) => void this.vuelta(e, req.url ?? '/', res))
    return e
  }
  /** Cómo va una entrada: esperando, listo (con la cuenta) o fallo (con qué pasó). */
  espera(id: string): { fin: Entrada['fin']; problema: string; cuenta?: string } {
    const e = this.entradas.get(id)
    if (!e) return { fin: 'fallo', problema: tr('servicios-gasto.cuentas.entrada_ya_no_esta') }
    return { fin: e.fin, problema: e.problema, ...(e.cuenta ? { cuenta: e.cuenta } : {}) }
  }
  private cerrarEntrada(estado: string, fin: Entrada['fin'], problema: string) {
    const e = this.entradas.get(estado)
    if (!e) return
    clearTimeout(e.reloj)
    if (e.fin === 'esperando') Object.assign(e, { fin, problema })
    // ya no recibe otra entrada; la página de respuesta alcanza a llegar antes de cortar lo que quede abierto
    e.srv.close()
    setTimeout(() => e.srv.closeAllConnections(), 2000).unref()
    // se recuerda un rato cómo terminó, para que la pantalla lo pueda preguntar
    setTimeout(() => this.entradas.delete(estado), 5 * 60_000).unref()
  }
  private async vuelta(e: Entrada, ruta: string, res: import('node:http').ServerResponse) {
    const pagina = (s: number, titulo: string, texto: string) =>
      void res.writeHead(s, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', /* con el puerto fijo, la próxima entrada no debe caer en esta conexión */ connection: 'close' }).end(`<!doctype html><meta charset="utf-8"><title>Puzel</title><body style="font-family:system-ui;max-width:32rem;margin:4rem auto;line-height:1.5"><h1>${titulo}</h1><p>${texto}</p></body>`)
    const u = new URL(ruta, 'http://127.0.0.1')
    if (u.pathname !== e.camino) return pagina(404, tr('servicios-gasto.cuentas.no_existe'), '')
    if (u.searchParams.get('state') !== e.estado || e.fin !== 'esperando') return pagina(400, tr('servicios-gasto.cuentas.no_resulto'), tr('servicios-gasto.cuentas.entrada_no_esperada'))
    const code = u.searchParams.get('code')
    if (!code) {
      this.cerrarEntrada(e.estado, 'fallo', tr('servicios-gasto.cuentas.no_diste_permiso_sitio'))
      return pagina(400, tr('servicios-gasto.cuentas.no_se_conecto'), tr('servicios-gasto.cuentas.no_diste_permiso'))
    }
    // un código sirve una vez: otra vuelta con el mismo estado ya no entra
    if (e.canjeando) return pagina(400, tr('servicios-gasto.cuentas.no_resulto'), tr('servicios-gasto.cuentas.entrada_no_esperada'))
    e.canjeando = true
    try {
      await e.canjear(code)
      const todas = this.leer().filter((c) => c.id !== e.borrador.id)
      todas.push({ ...e.borrador, falta: false })
      this.escribir(todas)
      e.cuenta = e.borrador.id
      this.cerrarEntrada(e.estado, 'listo', '')
      pagina(200, tr('servicios-gasto.cuentas.listo_conectado'), tr('servicios-gasto.cuentas.ya_puedes_cerrar'))
    } catch (x) {
      this.cerrarEntrada(e.estado, 'fallo', x instanceof Problema ? x.message : tr('servicios-gasto.cuentas.servicio_no_acepto', { error: limpiarError(x) }))
      pagina(400, tr('servicios-gasto.cuentas.no_se_conecto'), tr('servicios-gasto.cuentas.servicio_no_acepto_reintenta'))
    }
  }

  /**
   * El cliente de OAuth de una cuenta. Con `entrada`, para entrar (guarda en el borrador). Sin ella, para usarla: guarda
   * en el archivo, y si el servicio pide entrar de nuevo, marca la cuenta y no abre nada.
   */
  proveedor(c: Cuenta, o: { entrada?: Entrada } = {}): OAuthClientProvider {
    const e = o.entrada
    const guardar = (f: (x: Cuenta) => void) => (f(c), e ? undefined : this.cambiar(c.id, f))
    // al usarla se lee del archivo cada vez: otro cliente pudo renovar el pase entretanto
    const hoy = () => (e ? c : (this.cuenta(c.id) ?? c))
    return {
      get redirectUrl() {
        return c.redirect
      },
      get clientMetadata() {
        return { client_name: 'Puzel', redirect_uris: [c.redirect], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' }
      },
      state: () => e?.estado ?? '',
      clientInformation: () => hoy().cliente,
      saveClientInformation: (x) => guardar((y) => (y.cliente = x)),
      tokens: () => hoy().tokens,
      saveTokens: (t) => guardar((y) => ((y.tokens = t), (y.vence = t.expires_in ? Date.now() + t.expires_in * 1000 : undefined), (y.falta = false))),
      redirectToAuthorization: (u) => {
        if (e) return void (e.url = u.toString())
        guardar((y) => (y.falta = true))
        throw new UnauthorizedError(tr('servicios-gasto.cuentas.hay_que_entrar_de_nuevo'))
      },
      saveCodeVerifier: (v) => void (e ? (e.verificador = v) : undefined),
      codeVerifier: () => e?.verificador ?? '',
      saveDiscoveryState: (d) => guardar((y) => (y.descubrimiento = d)),
      discoveryState: () => hoy().descubrimiento,
      invalidateCredentials: (que) => {
        if (e) return
        guardar((y) => {
          if (que === 'all' || que === 'tokens') y.falta = true
          if (que === 'all' || que === 'discovery') delete y.descubrimiento
        })
      },
    }
  }
  /** Renueva el pase si vence pronto (con el pase de renovar). Si no se puede, la cuenta queda «falta entrar». */
  async vigente(id: string, forzar = false): Promise<Cuenta> {
    const ya = this.renovando.get(id)
    if (ya) return ya
    const c = this.cuenta(id)
    if (!c?.tokens) throw new UnauthorizedError(tr('servicios-gasto.cuentas.hay_que_entrar_de_nuevo'))
    if (forzar || (c.vence && c.vence < Date.now() + EXTRA_RENOVAR)) {
      if (!c.tokens.refresh_token) {
        this.cambiar(id, (y) => (y.falta = true))
        throw new UnauthorizedError(tr('servicios-gasto.cuentas.hay_que_entrar_de_nuevo'))
      }
      const p = this.renovar(c).finally(() => this.renovando.delete(id))
      this.renovando.set(id, p)
      return p
    }
    return c
  }
  private async renovar(c: Cuenta): Promise<Cuenta> {
    await auth(this.proveedor(c), { serverUrl: c.url, ...(this.o.fetchFn ? { fetchFn: this.o.fetchFn } : {}) })
    // la persona la pudo desconectar mientras tanto
    const hoy = this.cuenta(c.id)
    if (!hoy) throw new UnauthorizedError(tr('servicios-gasto.cuentas.hay_que_entrar_de_nuevo'))
    return hoy
  }

  /** Borra la cuenta de este computador y, si el servicio lo permite, le avisa que la sesión ya no sirve. false: el servicio no lo confirmó. */
  async desconectar(id: string): Promise<boolean> {
    const todas = this.leer()
    const c = todas.find((x) => x.id === id)
    if (!c) return true
    this.escribir(todas.filter((x) => x.id !== id))
    // y deja de usarse en cada app que la tenía elegida
    for (const app of this.appsConEleccion()) {
      const el = this.elegidas(app)
      if (el[c.servicio] === id) this.elegir(app, c.servicio, null)
    }
    // sin sesión guardada (el correo) no hay nada que anular
    if (!c.tokens) return true
    const pedir = this.o.fetchFn ?? fetch
    const deDonde = (x: unknown) => (x as { revocation_endpoint?: string } | undefined)?.revocation_endpoint
    // si no se guardó dónde se anula, se pregunta otra vez. Sin eso la sesión puede seguir viva: no se da por anulada
    const fin = deDonde(c.descubrimiento?.authorizationServerMetadata) ?? deDonde((await discoverOAuthServerInfo(c.url, { fetchFn: (u, x) => pedir(u, { ...x, signal: AbortSignal.timeout(5000) }) }).catch(() => undefined))?.authorizationServerMetadata)
    if (!fin) return false
    let bien = true
    const cliente = c.cliente?.client_id ?? ''
    for (const [token, tipo] of [[c.tokens.refresh_token, 'refresh_token'], [c.tokens.access_token, 'access_token']] as const) {
      if (!token) continue
      const r = await pedir(fin, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token, token_type_hint: tipo, client_id: cliente }), signal: AbortSignal.timeout(5000) }).catch(() => null)
      bien &&= !!r?.ok
    }
    return bien
  }

  // ---------- qué cuenta usa cada app ----------

  private archivoApp(app: string) {
    if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(app)) throw new Error(tr('servicios-gasto.cuentas.app_no_existe'))
    return join(this.carpeta, 'apps', `${app}.json`)
  }
  private appsConEleccion(): string[] {
    try {
      return readdirSync(join(this.carpeta, 'apps')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    } catch {
      return []
    }
  }
  /** Lo que la persona eligió para la app (solo lo elegido a mano). */
  elegidas(app: string): Record<string, Eleccion> {
    try {
      const f = this.archivoApp(app)
      if (lstatSync(f).isSymbolicLink()) return {}
      const x = JSON.parse(readFileSync(f, 'utf8'))
      return x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter((e): e is [string, string] => typeof e[1] === 'string')) : {}
    } catch {
      return {}
    }
  }
  /** `null` vuelve a lo de siempre (la primera cuenta conectada de ese servicio). */
  elegir(app: string, servicio: string, eleccion: Eleccion | null) {
    if (!/^[a-z0-9-]{1,40}$/.test(servicio)) throw new Error(tr('servicios-gasto.cuentas.no_conozco_servicio'))
    if (eleccion && eleccion !== NINGUNA) {
      const c = this.cuenta(eleccion)
      if (!c || c.servicio !== servicio) throw new Error(tr('servicios-gasto.cuentas.cuenta_no_es_de_servicio'))
    }
    const el = this.elegidas(app)
    if (eleccion === null) delete el[servicio]
    else el[servicio] = eleccion
    const f = this.archivoApp(app)
    if (Object.keys(el).length) escribirSeguro(f, JSON.stringify(el))
    else rmSync(f, { force: true })
  }
  /**
   * La cuenta que usa la app en cada servicio. Se conecta una vez y queda para todas tus apps: si no eligió nada, va la
   * primera cuenta conectada de ese servicio; «ninguna» la apaga solo para esa app.
   */
  usadas(app: string): Record<string, CuentaVisible | null> {
    const el = this.elegidas(app)
    const todas = this.lista()
    const por: Record<string, CuentaVisible | null> = {}
    // las personales no: cada app parte sin acceso, y solo usa la cuenta que la persona le eligió
    for (const c of todas) if (!PERSONALES.has(c.servicio) && !(c.servicio in por)) por[c.servicio] = c
    for (const [s, v] of Object.entries(el)) por[s] = v === NINGUNA ? null : (todas.find((c) => c.id === v && c.servicio === s) ?? por[s] ?? null)
    return por
  }
}

/** Un problema que Puzel ya explica en simple. */
class Problema extends Error {}

/** Un error del servicio, en corto y sin nada que parezca un pase. */
export function limpiarError(x: unknown): string {
  return String(x instanceof Error ? x.message : x).replace(/\b(Bearer\s+)?[A-Za-z0-9._~+/=-]{24,}\b/g, '[oculto]').slice(0, 200)
}

const almacenes = new Map<string, CuentasServicios>()
/** Las cuentas de un taller (una por raíz). */
export function cuentasDe(raiz: string): CuentasServicios {
  let c = almacenes.get(raiz)
  if (!c) almacenes.set(raiz, (c = new CuentasServicios(raiz)))
  return c
}
