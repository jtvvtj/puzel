/**
 * Arnés de las comprobaciones: levanta la app de verdad (con una base de datos nueva), le pone al lado un correo y una
 * pasarela de pago simulados, y la usa como lo harían varias personas a la vez. Todo en 127.0.0.1 y sin gastar tokens.
 *
 * La app corre encerrada cuando el sistema lo permite (solo ve su carpeta y Node, ver comprobar/encierro.sh) y con un
 * entorno limpio: las claves del usuario no le llegan.
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createHmac, randomBytes } from 'node:crypto'
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { connect, createServer as createTcp, type AddressInfo, type Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { safeTarget } from '../add'
import { t as tr } from '../idioma'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RECURSOS = join(AQUI, '..', '..', 'comprobar')
export const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** La app no cumple la regla (con lo que se vio). */
export class Falta extends Error {}
/** No se pudo comprobar: falló algo anterior a la regla (no arranca, la compra normal no funciona…). */
export class NoSePudo extends Error {}
export function exige(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new Falta(msg)
}
export function previo(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new NoSePudo(msg)
}

export interface Respuesta {
  s: number
  // biome-ignore lint: respuesta JSON de una app ajena
  j: any
  t: string
  h: Headers
  ms: number
}

/** Una persona con su navegador: guarda sus cookies entre llamadas. */
export class Cliente {
  cookies = new Map<string, string>()
  constructor(
    readonly url: string,
    readonly rutas: Record<string, string> = {},
  ) {}
  ruta(p: string) {
    for (const [de, a] of Object.entries(this.rutas)) if (p === de || p.startsWith(`${de}/`) || p.startsWith(`${de}?`)) return a + p.slice(de.length)
    return p
  }
  async pedir(metodo: string, p: string, cuerpo?: unknown, o: { h?: Record<string, string>; crudo?: string | Uint8Array; plazo?: number } = {}): Promise<Respuesta> {
    const h: Record<string, string> = { accept: 'application/json', origin: this.url, ...(this.cookies.size ? { cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') } : {}) }
    const body = o.crudo ?? (cuerpo === undefined ? undefined : JSON.stringify(cuerpo))
    if (body !== undefined) h['content-type'] = 'application/json'
    const t0 = performance.now()
    let r: Response
    try {
      r = await fetch(this.url + this.ruta(p), { method: metodo, headers: { ...h, ...o.h }, body: body as BodyInit, redirect: 'manual', signal: AbortSignal.timeout(o.plazo ?? 15_000) })
    } catch (e) {
      const c = (e as { cause?: { code?: string } }).cause?.code
      return { s: 0, j: null, t: c ?? (e as Error).name, h: new Headers(), ms: performance.now() - t0 }
    }
    for (const c of r.headers.getSetCookie()) {
      const [par, ...attrs] = c.split(';')
      const i = par!.indexOf('=')
      const borra = attrs.some((a) => /max-age=0\b|expires=thu, 01 jan 1970/i.test(a)) || !par!.slice(i + 1)
      if (borra) this.cookies.delete(par!.slice(0, i).trim())
      else this.cookies.set(par!.slice(0, i).trim(), par!.slice(i + 1))
    }
    const t = await r.text().catch(() => '')
    let j: unknown = null
    try {
      j = JSON.parse(t)
    } catch {}
    return { s: r.status, j, t, h: r.headers, ms: performance.now() - t0 }
  }
  get = (p: string, o?: Parameters<Cliente['pedir']>[3]) => this.pedir('GET', p, undefined, o)
  post = (p: string, c: unknown = {}, o?: Parameters<Cliente['pedir']>[3]) => this.pedir('POST', p, c, o)
  patch = (p: string, c: unknown = {}, o?: Parameters<Cliente['pedir']>[3]) => this.pedir('PATCH', p, c, o)
  put = (p: string, c: unknown = {}, o?: Parameters<Cliente['pedir']>[3]) => this.pedir('PUT', p, c, o)
  del = (p: string, o?: Parameters<Cliente['pedir']>[3]) => this.pedir('DELETE', p, undefined, o)
}

export type Modo = 'normal' | 'lento' | 'cuelga' | 'falla' | 'basura'
export interface Correo {
  para: string
  asunto: string
  texto: string
}
export interface Cobro {
  id: string
  pedidoId: string
  monto: number
  moneda?: string
  estado: 'pendiente' | 'aprobado' | 'rechazado'
  url: string
}
export interface Llamada {
  servicio: string
  metodo: string
  ruta: string
  cuerpo: unknown
  h: IncomingMessage['headers']
  at: number
}

/** Para que una respuesta de `extra` salga con otro estado que 200 (204 = sin cuerpo). */
export class ConEstado {
  estado: number
  cuerpo: unknown
  constructor(estado: number, cuerpo?: unknown) {
    this.estado = estado
    this.cuerpo = cuerpo
  }
}

/** Los servicios de afuera, simulados: guardan lo que recibieron y pueden fallar a propósito. */
export class Servicios {
  correos: Correo[] = []
  cobros: Cobro[] = []
  reembolsos: { cobroId: string; monto: number }[] = []
  llamadas: Llamada[] = []
  modo: Record<string, Modo> = {}
  /** respuestas extra por «MÉTODO /ruta» (para servicios propios de cada tipo de app) */
  extra: Record<string, (cuerpo: any, ruta: string) => unknown> = {}
  readonly secreto = randomBytes(16).toString('hex')
  private srv!: Server
  url = ''
  /** Solo en la vista previa: la persona «paga» en una página de mentira. Avisa a la app y dice a dónde volver. */
  alPagar?: (c: Cobro, crudo: string, firma: string) => Promise<string>
  async abrir() {
    this.srv = createServer((req, res) => void this.atender(req, res))
    await new Promise<void>((ok) => this.srv.listen(0, '127.0.0.1', ok))
    this.url = `http://127.0.0.1:${(this.srv.address() as AddressInfo).port}`
    return this
  }
  cerrar() {
    this.srv.closeAllConnections()
    this.srv.close()
  }
  private async atender(req: IncomingMessage, res: import('node:http').ServerResponse) {
    const partes: Buffer[] = []
    for await (const c of req) partes.push(c as Buffer)
    let cuerpo: any = Buffer.concat(partes).toString('utf8')
    try {
      cuerpo = JSON.parse(cuerpo)
    } catch {}
    const ruta = req.url ?? '/'
    const servicio = ruta.split(/[/?]/)[1] ?? ''
    const grupo = servicio === 'reembolsos' ? 'cobros' : servicio
    this.llamadas.push({ servicio, metodo: req.method ?? '', ruta, cuerpo, h: req.headers, at: Date.now() })
    const modo = this.modo[grupo] ?? 'normal'
    if (modo === 'cuelga') return
    if (modo === 'lento') await esperar(5000)
    const enviar = (s: number, j: unknown) => res.writeHead(s, { 'content-type': 'application/json' }).end(JSON.stringify(j))
    if (modo === 'falla') return void enviar(503, { error: 'servicio caído (simulado)' })
    if (modo === 'basura') return void res.writeHead(200, { 'content-type': 'text/html' }).end('<html>mantención</html>')
    const propia = Object.entries(this.extra).find(([k]) => {
      const [m, r] = k.split(' ')
      return m === req.method && (ruta === r || ruta.startsWith(`${r}/`) || ruta.startsWith(`${r}?`))
    })
    if (propia) {
      const r = propia[1](cuerpo, ruta)
      if (!(r instanceof ConEstado)) return void enviar(200, r)
      return void (r.estado === 204 ? res.writeHead(204).end() : enviar(r.estado, r.cuerpo))
    }
    if (servicio === 'correo' && req.method === 'POST') {
      this.correos.push({ para: String(cuerpo?.para ?? ''), asunto: String(cuerpo?.asunto ?? ''), texto: String(cuerpo?.texto ?? '') })
      return void enviar(202, { ok: true })
    }
    if (servicio === 'cobros' && req.method === 'POST') {
      // como las pasarelas reales: la misma llave de idempotencia devuelve el mismo cobro
      const llave = req.headers['idempotency-key']
      const antes = llave && this.llaves.get(String(llave))
      if (antes) return void enviar(200, antes)
      const c: Cobro = { id: `cob_${randomBytes(6).toString('hex')}`, pedidoId: String(cuerpo?.pedidoId ?? ''), monto: cuerpo?.monto, moneda: cuerpo?.moneda, estado: 'pendiente', url: '' }
      c.url = `${this.url}/pagar/${c.id}`
      this.cobros.push(c)
      if (llave) this.llaves.set(String(llave), c)
      return void enviar(201, c)
    }
    if (servicio === 'cobros' && req.method === 'GET') {
      const c = this.cobros.find((x) => ruta.endsWith(x.id))
      return void enviar(c ? 200 : 404, c ?? { error: 'no existe' })
    }
    if (servicio === 'pagar' && this.alPagar) {
      const c = this.cobros.find((x) => x.id === ruta.split(/[/?]/)[2])
      if (!c) return void enviar(404, { error: 'no existe' })
      if (req.method === 'POST' && c.estado === 'pendiente') {
        c.estado = cuerpo === 'pagar=si' ? 'aprobado' : 'rechazado'
        const crudo = JSON.stringify({ id: `ev_${randomBytes(8).toString('hex')}`, tipo: `pago.${c.estado}`, cobroId: c.id, pedidoId: c.pedidoId, monto: c.monto, creado: new Date().toISOString() })
        return void res.writeHead(303, { location: await this.alPagar(c, crudo, this.firmar(crudo)) }).end()
      }
      return void res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" }).end(
        `<!doctype html><html lang="es"><meta name="viewport" content="width=device-width"><title>Pago de prueba</title><style>body{font:20px/1.5 system-ui;max-width:26rem;margin:12vh auto;padding:0 1.5rem}button{font:inherit;padding:.8rem 1.4rem;margin:.5rem .5rem 0 0;border-radius:.6rem;border:1px solid #888;cursor:pointer}</style><h1>Pago de prueba</h1>${c.estado === 'pendiente' ? `<p>Son $${Number(c.monto).toLocaleString('es-CL')}. No se cobra nada de verdad.</p><form method="post"><button name="pagar" value="si">Pagar</button><button name="pagar" value="no">Rechazar</button></form>` : `<p>Este pago ya quedó ${c.estado}.</p>`}</html>`,
      )
    }
    if (servicio === 'reembolsos' && req.method === 'POST') {
      this.reembolsos.push({ cobroId: String(cuerpo?.cobroId ?? ''), monto: Number(cuerpo?.monto) })
      return void enviar(201, { id: `re_${randomBytes(6).toString('hex')}`, ...cuerpo })
    }
    enviar(404, { error: 'no existe' })
  }
  private llaves = new Map<string, Cobro>()
  firmar = (crudo: string, secreto = this.secreto) => createHmac('sha256', secreto).update(crudo).digest('hex')
  async correoPara(email: string, re = /./, ms = 4000): Promise<Correo | undefined> {
    const fin = Date.now() + ms
    for (;;) {
      const c = [...this.correos].reverse().find((x) => x.para.toLowerCase() === email.toLowerCase() && re.test(`${x.asunto} ${x.texto}`))
      if (c || Date.now() > fin) return c
      await esperar(60)
    }
  }
}

/**
 * Puerto para la app, fuera del rango que el sistema reparte solo. Cada proceso usa su propio tramo: varias
 * comprobaciones en paralelo (en procesos distintos) no eligen el mismo.
 */
const TRAMO = 100
const primero = 10_000 + (process.pid % 220) * TRAMO
let siguiente = Math.floor(Math.random() * TRAMO)
/** Puertos que fetch y los navegadores se niegan a abrir («bad port»): la app andaría y parecería que no. */
export const VETADOS = new Set([1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060, 5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080])
export async function puertoLibre(): Promise<number> {
  for (let i = 0; i < 3 * TRAMO; i++) {
    const p = primero + (siguiente++ % TRAMO)
    if (VETADOS.has(p)) continue
    const s = createTcp()
    const libre = await new Promise<boolean>((ok) => s.once('error', () => ok(false)).listen(p, '127.0.0.1', () => ok(true)))
    if (!libre) continue
    await new Promise((ok) => s.close(ok))
    return p
  }
  throw new NoSePudo(tr('motor-barrido.arnes.sin_puerto'))
}

export const nodeMezclado = () => tr('motor-barrido.arnes.node_mezclado')
/** La carpeta de Node se presta entera, así que tiene que ser solo de Node (la del paquete oficial), no algo como ~/.local. */
export function carpetaDeNode(nodo: string): string {
  if (/^\/usr(\/local)?$/.test(nodo)) return nodo
  const hay = existsSync(nodo) ? readdirSync(nodo) : []
  const oficial = ['bin', 'lib', 'include', 'share', 'LICENSE', 'README.md', 'CHANGELOG.md']
  if (!hay.includes('LICENSE') || !hay.includes('CHANGELOG.md') || hay.some((x) => !oficial.includes(x))) throw new Error(nodeMezclado())
  return nodo
}

let encierra: boolean | undefined
/** ¿Se puede encerrar la app? (espacios de nombres de Linux; en otros sistemas corre con el entorno limpio y nada más) */
export function puedeEncerrar(): boolean {
  encierra ??= !process.env.PUZEL_SIN_ENCIERRO && process.platform === 'linux' && spawnSync('unshare', ['-Urmpin', '--fork', '--kill-child', '--mount-proc', 'ip', 'link', 'set', 'lo', 'up'], { stdio: 'ignore' }).status === 0
  return encierra
}

/** Por carpeta de app: lo que se ve y no se puede escribir mientras dura una tarea de dos IA (equipo/cuidado.ts). */
export const cerradas = new Map<string, string[]>()
/** Comando para correr algo dentro de la carpeta de la app, encerrado si se puede. */
export function comando(dir: string, args: string[], o: { red?: boolean } = {}): [string, string[]] {
  const nodo = dirname(dirname(process.execPath))
  if (!puedeEncerrar()) return [args[0]!, args.slice(1)]
  carpetaDeNode(nodo)
  const no = cerradas.get(dir)
  const antes = no?.length ? [`PUZEL_NO_TOCAR=${no.join('\n')}`, 'unshare'] : []
  return [antes.length ? 'env' : 'unshare', [...antes, '-Urmpi', '--fork', '--kill-child', '--mount-proc', ...(o.red === false ? ['-n'] : []), join(RECURSOS, 'encierro.sh'), dir, nodo, '-', String(process.getuid!()), String(process.getgid!()), ...args]]
}
export const entornoLimpio = (mas: Record<string, string> = {}): Record<string, string> => ({
  PATH: `${join(dirname(dirname(process.execPath)), 'bin')}:/usr/local/bin:/usr/bin:/bin`,
  HOME: '/tmp/casa',
  LANG: 'C.UTF-8',
  TZ: process.env.TZ ?? '',
  npm_config_update_notifier: 'false',
  ...mas,
})

export const ADMIN = { email: 'admin@prueba.cl', clave: 'Clave-de-Admin-2026!' }
export const CLAVE = 'Una-clave-larga-y-rara-71'

export interface Arranque {
  /** segundos que se adelanta el reloj */
  adelanto?: number
  env?: Record<string, string>
}

export interface Puente {
  carpeta: string
  programa: string
  cerrar: () => void
}
/**
 * El lado de afuera del puente (ver comprobar/puente.mjs): escucha en el puerto que abre el navegador y reparte cada
 * conexión a una de las que ofreció la app. Los sockets los crea este lado; la app no puede cambiarlos por enlaces.
 */
export async function abrirPuente(puerto: number, servicios: number): Promise<Puente> {
  const carpeta = mkdtempSync(join(tmpdir(), 'puzel-puente-'))
  const libres: Socket[] = []
  const esperan: Socket[] = []
  const todas = new Set<Socket>()
  const anota = (s: Socket) => {
    todas.add(s)
    s.on('error', () => s.destroy()).on('close', () => todas.delete(s))
  }
  const unir = (a: Socket, b: Socket) => {
    a.pipe(b).pipe(a)
    a.on('close', () => b.destroy())
    b.on('close', () => a.destroy())
  }
  const repartir = () => {
    while (libres.length && esperan.length) {
      const [b, a] = [esperan.shift()!, libres.shift()!]
      if (b.destroyed) libres.unshift(a)
      else if (a.destroyed) esperan.unshift(b)
      else unir(b, a)
    }
  }
  const navegador = createTcp((s) => (anota(s), esperan.push(s), repartir()))
  const app = createTcp((s) => (anota(s), libres.push(s), repartir()))
  const serv = createTcp((s) => {
    const d = connect(servicios, '127.0.0.1')
    anota(s)
    anota(d)
    unir(s, d)
  })
  await Promise.all([
    new Promise<void>((ok, no) => navegador.once('error', no).listen(puerto, '127.0.0.1', ok)),
    new Promise<void>((ok, no) => app.once('error', no).listen(join(carpeta, 'app.sock'), ok)),
    ...(servicios ? [new Promise<void>((ok, no) => serv.once('error', no).listen(join(carpeta, 'serv.sock'), ok))] : []),
  ])
  return {
    carpeta,
    programa: readFileSync(join(RECURSOS, 'puente.mjs'), 'utf8').replace('process.argv.slice(2)', 'process.argv.slice(1)'),
    cerrar: () => {
      for (const s of [navegador, app, serv]) s.close()
      for (const s of todas) s.destroy()
      rmSync(carpeta, { recursive: true, force: true })
    },
  }
}

/** Una app levantada con su base de datos propia. */
export class App {
  url = ''
  salida = ''
  private hijo: ChildProcess | null = null
  /** vista previa: sin red (solo el puente) y sin poder escribir fuera de sus datos */
  static aislar = false
  aislada = App.aislar
  private puente: Puente | null = null
  readonly datos: string
  constructor(
    readonly dir: string,
    readonly serv: Servicios,
    readonly rutas: Record<string, string>,
    /** otra copia de la misma app: comparte su base de datos */
    gemela?: App,
  ) {
    // la app escribe en su carpeta y podría dejar un enlace: no se escribe a través de él
    this.datos = gemela?.datos ?? safeTarget(dir, `.puzel/tmp/${randomBytes(5).toString('hex')}`)
    mkdirSync(this.datos, { recursive: true })
    if (!gemela) copyFileSync(join(RECURSOS, 'reloj.mjs'), join(this.datos, 'reloj.mjs'), constants.COPYFILE_EXCL)
  }
  async iniciar(o: Arranque = {}) {
    const puerto = await puertoLibre()
    this.url = `http://127.0.0.1:${puerto}`
    const puente = this.aislada && puedeEncerrar() ? await abrirPuente(puerto, Number(new URL(this.serv.url).port)) : null
    this.puente = puente
    const [c, a] = puente ? comando(this.dir, ['node', '--input-type=module', '-e', puente.programa, String(puerto), new URL(this.serv.url).port, 'npm', 'start', '--silent'], { red: false }) : comando(this.dir, ['npm', 'start', '--silent'])
    this.hijo = spawn(c, a, {
      cwd: this.dir,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: entornoLimpio({
        PORT: String(puerto),
        HOST: '127.0.0.1',
        NODE_ENV: 'production',
        APP_URL: this.url,
        DB_PATH: join(this.datos, 'datos.db'),
        ARCHIVOS_PATH: join(this.datos, 'archivos'),
        SERVICIOS_URL: this.serv.url,
        CORREO_URL: `${this.serv.url}/correo`,
        AVISOS_URL: `${this.serv.url}/push`,
        SMS_URL: `${this.serv.url}/sms`,
        IA_URL: `${this.serv.url}/ia`,
        PAGO_URL: this.serv.url,
        PAGO_SECRETO: this.serv.secreto,
        APP_SECRETO: 'secreto-solo-para-pruebas-0123456789abcdef',
        ADMIN_EMAIL: ADMIN.email,
        ADMIN_CLAVE: ADMIN.clave,
        ...(o.adelanto ? { PUZEL_ADELANTO: String(o.adelanto), NODE_OPTIONS: `--import=${join(this.datos, 'reloj.mjs')}` } : {}),
        ...o.env,
        ...(puente ? { PUZEL_PUENTE: puente.carpeta, PUZEL_DATOS: this.datos } : {}),
      }),
    })
    const junta = (d: unknown) => (this.salida = (this.salida + String(d)).slice(-200_000))
    this.hijo.stdout!.on('data', junta)
    this.hijo.stderr!.on('data', junta)
    let murio = false
    this.hijo.on('exit', () => (murio = true))
    const fin = Date.now() + 25_000
    while (Date.now() < fin && !murio) {
      try {
        const r = await fetch(`${this.url}/api/salud`, { signal: AbortSignal.timeout(2000) })
        await r.arrayBuffer()
        return this
      } catch {
        await esperar(80)
      }
    }
    // primero la línea que dice qué pasó, después dónde (en el código de la app)
    const lineas = this.salida.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.trimEnd()).filter(Boolean)
    const error = lineas.filter((l) => /^\S*(Error|Exception)\b.*:|Cannot find|EADDRINUSE|ERR_/.test(l) && !/^\s+(code|errcode):/.test(l)).slice(0, 2)
    const lugar = lineas.find((l) => /^\s+at /.test(l) && l.includes(this.dir) && !l.includes('node_modules') && !/[\\/]base[\\/]/.test(l)) ?? lineas.find((l) => /^\s+at /.test(l) && l.includes(this.dir) && !l.includes('node_modules'))
    const cola = (error.length ? [...error, ...(lugar ? [lugar.trim()] : [])] : lineas.slice(-5)).join('\n').replaceAll(this.dir, '.').slice(0, 600)
    await this.detener()
    throw new NoSePudo(cola ? tr('motor-barrido.arnes.no_arranco_dijo', { cola }) : tr('motor-barrido.arnes.no_arranco'))
  }
  async detener(senal: NodeJS.Signals = 'SIGTERM') {
    const h = this.hijo
    this.hijo = null
    this.puente?.cerrar()
    this.puente = null
    if (!h?.pid || h.exitCode !== null) return
    const ya = new Promise<void>((ok) => h.once('exit', () => ok()))
    const matar = (s: NodeJS.Signals) => {
      try {
        process.kill(-h.pid!, s)
      } catch {}
    }
    matar(senal)
    await Promise.race([ya, esperar(1500)])
    matar('SIGKILL')
    await Promise.race([ya, esperar(1500)])
  }
  async reiniciar(o: Arranque = {}) {
    await this.detener()
    return this.iniciar(o)
  }
  cliente = () => new Cliente(this.url, this.rutas)

  /** Crea una cuenta (confirma el correo si la app lo pide) y deja la sesión abierta. */
  async cuenta(nombre = 'ana', clave = CLAVE): Promise<Cliente & { email: string }> {
    const c = this.cliente() as Cliente & { email: string }
    c.email = `${nombre.replace(/\W/g, '').slice(0, 20) || 'x'}.${randomBytes(3).toString('hex')}@prueba.cl`
    const r = await c.post('/api/cuentas/registro', { email: c.email, clave, nombre })
    previo(r.s >= 200 && r.s < 300, tr('motor-barrido.arnes.crear_cuenta', { estado: r.s, texto: r.t.slice(0, 120) }))
    const correo = await this.serv.correoPara(c.email, /token=/, 2500)
    if (correo) await c.post('/api/cuentas/confirmar', { token: tokenDe(correo.texto) })
    const e = await c.post('/api/cuentas/entrar', { email: c.email, clave })
    previo(e.s >= 200 && e.s < 300, tr('motor-barrido.arnes.entrar', { estado: e.s, texto: e.t.slice(0, 120) }))
    return c
  }
  /** Sesión de administración (con segundo paso por correo si la app lo exige). */
  async admin(): Promise<Cliente> {
    const c = this.cliente()
    const antes = this.serv.correos.length
    const r = await c.post('/api/cuentas/entrar', { email: ADMIN.email, clave: ADMIN.clave })
    previo(r.s >= 200 && r.s < 300, tr('motor-barrido.arnes.admin', { estado: r.s, texto: r.t.slice(0, 120) }))
    let codigo: string | undefined
    const fin = Date.now() + (r.j?.codigo === 'pendiente' ? 4000 : 0)
    do {
      codigo = this.serv.correos.slice(antes).map((m) => /\b\d{6}\b/.exec(`${m.asunto} ${m.texto}`)?.[0]).find(Boolean)
      if (!codigo) await esperar(50)
    } while (!codigo && Date.now() < fin)
    if (codigo) await c.post('/api/cuentas/codigo', { codigo })
    return c
  }
  async cerrar() {
    await this.detener()
    rmSync(this.datos, { recursive: true, force: true })
  }
}
export const tokenDe = (texto: string) => /token=([\w.~%-]+)/.exec(texto)?.[1] ?? ''

export type Estado = 'cumple' | 'falta' | 'no_comprobada'
export interface Resultado {
  regla: number
  estado: Estado
  detalle: string
  ms: number
}
export interface Ctx {
  dir: string
  serv: Servicios
  /** levanta la app con una base nueva (o una segunda copia sobre la base de otra) */
  app: (o?: Arranque, gemela?: App) => Promise<App>
}
export type Sonda = (c: Ctx) => Promise<void>

/** Corre una comprobación con su propia app y sus propios servicios; siempre limpia al terminar.
 * `aislada`: para pedidos que no escribió Puzel (los de un agente, los de una regla de la persona): la app corre sin
 * internet y sin poder escribir fuera de sus datos. Si este computador no puede encerrarla, no se corre. */
export async function correrSonda(regla: number, sonda: Sonda, dir: string, rutas: Record<string, string> = {}, o: { aislada?: boolean } = {}): Promise<Resultado> {
  const t0 = Date.now()
  const serv = await new Servicios().abrir()
  const apps: App[] = []
  let limite: NodeJS.Timeout | undefined
  const fin = (estado: Estado, detalle = ''): Resultado => ({ regla, estado, detalle: detalle.slice(0, 900), ms: Date.now() - t0 })
  try {
    const ctx: Ctx = {
      dir,
      serv,
      app: async (arranque, gemela) => {
        if (o.aislada && !puedeEncerrar()) throw new NoSePudo(tr('motor-barrido.arnes.sin_encierro'))
        const a = new App(dir, serv, rutas, gemela)
        if (o.aislada) a.aislada = true
        apps.push(a)
        return a.iniciar(arranque)
      },
    }
    await Promise.race([
      sonda(ctx),
      new Promise((_, mal) => {
        limite = setTimeout(() => mal(new NoSePudo(tr('motor-barrido.arnes.tardo'))), 120_000)
      }),
    ])
    return fin('cumple')
  } catch (e) {
    if (e instanceof Falta) return fin('falta', e.message)
    return fin('no_comprobada', e instanceof NoSePudo ? e.message : tr('motor-barrido.arnes.error', { error: (e as Error).message }))
  } finally {
    clearTimeout(limite)
    await Promise.all(apps.map((a) => a.cerrar()))
    serv.cerrar()
  }
}

/** Varias a la vez (cada una con su app). */
export async function correrSondas(lista: [number, Sonda][], dir: string, o: { rutas?: Record<string, string>; aLaVez?: number; alTerminar?: (r: Resultado) => void } = {}): Promise<Resultado[]> {
  const cola = [...lista]
  const res: Resultado[] = []
  const obrero = async () => {
    for (let x = cola.shift(); x; x = cola.shift()) {
      const r = await correrSonda(x[0], x[1], dir, o.rutas)
      res.push(r)
      o.alTerminar?.(r)
    }
  }
  await Promise.all(Array.from({ length: Math.min(o.aLaVez ?? 4, lista.length) }, obrero))
  return res.sort((a, b) => a.regla - b.regla)
}
export const hayServidor = (dir: string) => existsSync(join(dir, 'package.json'))
