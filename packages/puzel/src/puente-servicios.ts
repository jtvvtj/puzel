/**
 * El puente de servicios: un MCP de Puzel que corre fuera del encierro y deja a la IA (Claude Code u OpenCode, en el
 * chat y en la terminal) usar las cuentas que la persona conectó (Vercel, Supabase…) sin ver nunca la sesión.
 *
 * - Escucha en un socket de este computador (<raíz>/.puzel/servicios/puente.sock, con llave). Al encierro de cada app
 *   llega un relevo propio (`relevo`), en su carpeta de red: el relevo dice de qué app es, así que la IA solo ve las
 *   cuentas elegidas para esa app. Adentro, comprobar/servicios.mjs une ese socket con la entrada y salida de la IA.
 * - Por cada cuenta, las herramientas del servicio con prefijo (vercel_trabajo__list_projects); el pedido se reenvía
 *   al servidor oficial con el pase de esa cuenta, que se renueva solo cuando vence.
 * - Frenos: lo que borra, cuesta plata o publica espera que la persona lo permita en Puzel, aunque la IA esté en
 *   «no preguntes nada». Todo queda anotado por app (sin pases ni valores).
 * - Las cuentas personales (correo, Google, Notion) tienen permisos propios: leer, una vez por conversación; enviar, crear
 *   o escribir, siempre (correo-herramientas.ts, google-herramientas.ts). Desde que la IA leyó algo de ellas, toda la app queda marcada (correo-leido.ts): sus asistentes llegan solo a su
 *   modelo, por un filtro (salida-modelo.ts), y a los sitios que la persona permita. Un correo con órdenes escondidas no
 *   puede sacar datos por una dirección web.
 */
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { closeSync, constants, existsSync, lstatSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs'
import { connect, createServer, type Server as ServidorRed, type Socket } from 'node:net'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from '@modelcontextprotocol/sdk/types.js'
import { carpetaDe } from './abiertas'
import { NoSirve, parecidas, porImap, sinOcultas, type Mensaje } from './correo'
import { cortarSalidas, leyoCorreo, marcarLeido, quitarMarca } from './correo-leido'
import { ajeno, HERRAMIENTAS_CORREO, mal, NO, REGLAS_AJENO, usarCorreo, YA_NO, type Accion, type Permisos, type Tema } from './correo-herramientas'
import type { PideGoogle } from './google'
import { herramientasGoogle, usarGoogle } from './google-herramientas'
import type { Cuidado } from './encierro-agente'
import { corto, permitidaNotion, rechazoNotion, soloLeeNotion } from './notion'
import type { AgentName } from './open'
import { anotarLectura } from './lecturas'
import { nombreServidor } from './salida-red'
import { carpetaSegura, CORREO, cuentasDe, GOOGLE, NOTION, PERSONALES, escribirSeguro, limpiarError, type CuentasServicios, type CuentaVisible } from './servicios-cuentas'
import { t as tr } from './idioma'

/** Lo que hace el programa de adentro del encierro: une su entrada y salida con el socket del relevo. */
export const UNIR = join(import.meta.dirname, '..', 'comprobar', 'servicios.mjs')
/** Dónde queda el relevo dentro del encierro (la carpeta de red se monta en /tmp/red). */
export const SOCKET_ADENTRO = '/tmp/red/servicios.sock'
const ESPERA_PERMISO = 5 * 60_000

// ---------- frenos ----------

const BORRA = /(delete|remove|destroy|drop|purge|erase|revoke|reset|rollback|wipe|borrar|eliminar)/i
const PAGA = /(buy|purchase|pay(ment)?s?\b|charge|refund|invoice|subscri|billing|credits|create_(project|branch|database|db|store|organization|team)|domain)/i
const PUBLICA = /(deploy|publish|promote|production|release|go_live)/i
const SQL_CAMBIA = /\b(drop|delete|truncate|alter|update|insert|grant|revoke)\b/i
/** Solo leen: se reconocen por cómo empieza su nombre (si el servicio no lo marca él mismo). */
const LEE = /^(list|get|search|read|describe|show|find|fetch|retrieve|view|lookup|check|count|status|whoami|docs?|help)(_|$)/i
/** Una consulta SQL que solo lee: un único SELECT (o WITH … SELECT), sin «;» de más ni órdenes que cambian datos. */
/**
 * Funciones que se pueden llamar dentro de un SELECT sin cambiar nada. Cualquier otra (setval, pg_terminate_backend,
 * dblink_exec, query_to_xml, una función propia de la base que borra…) cambia o puede cambiar datos: espera permiso.
 */
const FUNCIONES_QUE_LEEN = new Set(
  ('in exists any all some values over filter within as and or not on using from join where select case when then else cast coalesce nullif greatest least ' +
    'count sum avg min max array_agg string_agg json_agg jsonb_agg json_object_agg jsonb_object_agg bool_and bool_or every row_number rank dense_rank lag lead first_value last_value ntile percentile_cont percentile_disc ' +
    'lower upper length char_length trim ltrim rtrim btrim substring substr replace concat concat_ws left right position strpos split_part initcap lpad rpad format regexp_replace regexp_match starts_with md5 ' +
    'abs round ceil ceiling floor trunc mod power sqrt random ' +
    'now current_date current_timestamp date_trunc date_part extract to_char to_date to_timestamp age make_date make_interval interval ' +
    'json_build_object jsonb_build_object json_build_array jsonb_build_array to_json to_jsonb jsonb_array_length json_array_length jsonb_typeof jsonb_extract_path_text array_length unnest cardinality row').split(' '),
)
const soloSelect = (q: string) => {
  const t = q.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, ' ').trim().replace(/;\s*$/, '')
  if (t.includes(';') || !/^(select|with)\b/i.test(t) || SQL_CAMBIA.test(t) || /\b(into|copy|call|execute|do|for\s+(update|share|no\s+key|key))\b/i.test(t)) return false
  // cada «nombre(» tiene que ser una función que solo lee (con o sin esquema: pg_catalog.setval también cuenta)
  return [...t.matchAll(/([A-Za-z_][\w$]*)\s*\(/g)].every((m) => FUNCIONES_QUE_LEEN.has(m[1]!.toLowerCase()) && !/\.\s*$/.test(t.slice(0, m.index)))
}
/**
 * Por qué una herramienta espera permiso de la persona, o null si puede ir sola. Falla cerrado: lo que no se sabe que
 * solo lee, espera permiso.
 */
export function frena(t: Pick<Tool, 'name' | 'annotations'>, args: Record<string, unknown> = {}): string | null {
  const a = t.annotations ?? {}
  if (a.destructiveHint === true) return tr('motor-barrido.permiso.para_siempre')
  const n = `${t.name} ${a.title ?? ''}`
  const base = t.name.replace(/^[a-z0-9-]+_[a-z0-9-]+__/i, '')
  // las consultas SQL se miran siempre por lo que traen, aunque digan que solo leen
  if (/(sql|query|migration)/i.test(n)) {
    const valores = Object.values(args)
    const consultas = valores.filter((v): v is string => typeof v === 'string')
    // lo que no es texto (un objeto con otra consulta adentro) no se puede revisar: espera permiso
    if (/migration/i.test(n) || !consultas.length || consultas.length !== valores.length || !consultas.every(soloSelect)) return tr('motor-barrido.permiso.datos')
    return null
  }
  if (BORRA.test(n)) return tr('motor-barrido.permiso.borra')
  if (PAGA.test(n)) return tr('motor-barrido.permiso.plata')
  if (PUBLICA.test(n)) return tr('motor-barrido.permiso.publica')
  if (a.readOnlyHint === true || LEE.test(base)) return null
  return tr('motor-barrido.permiso.cambia')
}

export interface Pendiente {
  id: string
  app: string
  servicio: string
  apodo: string
  herramienta: string
  motivo: string
  /** qué pidió la IA, en corto, para que la persona decida */
  detalle: string
  cuando: string
  /** los de las cuentas personales: leer, enviar un mensaje, crear o escribir algo, contestar lo que pregunta Google o, después de leer, salir a un sitio. Sin esto, un servicio cualquiera */
  tipo?: 'leer' | 'enviar' | 'escribir' | 'google' | 'salida'
  /** qué se quiere leer */
  tema?: Tema
  /** lo que se va a crear o escribir, entero */
  accion?: Accion
  /** lo que pregunta Google, con sus palabras. `mensaje` o `accion`: lo que se está por hacer */
  google?: PideGoogle
  /** el mensaje entero, tal como se va a enviar */
  mensaje?: Mensaje
  /** ese mensaje no se envía: queda en los borradores */
  borrador?: boolean
  /** destinatarios que se parecen a otra dirección conocida y no son la misma */
  ojo?: { es: string; parece: string }[]
  /** el sitio al que quiere salir */
  sitio?: string
  /** esta app ya leyó el correo: lo que se pide puede llevar algo de él, y se muestra abierto */
  leyo?: boolean
  /** la IA de esta conversación es gratis (o puede serlo, en la terminal): algunas guardan lo que reciben */
  gratis?: Gratis
}
type Gratis = 'si' | 'quizas' | 'no'
/** De qué conversación viene un pedido. Lo dice Puzel al abrir el encierro, no la IA. */
export interface Sesion {
  conv: string
  gratis: Gratis
  /** qué IA es: si la persona la cambia, lo que lea iría a otra empresa y se pregunta de nuevo */
  ia?: string
  /** su salida a internet pasa por `vigila`: sin eso no se le entrega ningún correo */
  vigilada: boolean
}
/** Cuántos «no» a sitios nuevos se le muestran a la persona por conversación: después, la respuesta es «no» sin preguntar. */
const MAX_NO = 5
/** Preguntas a la vez de una app: una IA engañada no puede tapar la pantalla de avisos. */
const MAX_ESPERAS = 5
/** Direcciones que se recuerdan por app y cuenta, y cuántas puede sumar una sola lectura: un correo no puede llenarlo solo. */
const MAX_VISTAS = 500
const MAX_POR_VEZ = 50
/** Lo más largo que se muestra (y por eso, lo más largo que se deja pasar) de un pedido a un servicio. */
const MAX_DETALLE = 20_000
const MAX_NOTION = 60_000
interface Espera { p: Pendiente; decidir: (si: boolean) => void }

interface Conectada { cuenta: CuentaVisible; nombre: string; cliente: Client | null; herramientas: Tool[] | null; error: string }

export class PuenteServicios {
  private esperas = new Map<string, Espera>()
  private oyentes = new Set<(p: Pendiente[]) => void>()
  private socket: ServidorRed | null = null
  /** permisos de leer el correo ya dados: conversación, cuenta y si la IA es gratis */
  private leen = new Map<string, Promise<boolean>>()
  /** sitios ya contestados después de leer un correo, por conversación */
  private sitios = new Map<string, Promise<boolean>>()
  /** «no» a sitios, por conversación */
  private negados = new Map<string, number>()
  /** direcciones que han pasado por aquí, por app y cuenta: para avisar de una que se parece a otra y no es la misma */
  private vistas = new Map<string, Set<string>>()
  constructor(
    readonly cuentas: CuentasServicios,
    private readonly o: { esperaPermiso?: number; fetchFn?: typeof fetch; /** lo abrió el programa de escritorio */ escritorio?: boolean } = {},
  ) {}

  // ---------- permisos ----------

  pendientes(app?: string): Pendiente[] {
    return [...this.esperas.values()].map((e) => e.p).filter((p) => !app || p.app === app)
  }
  /** La persona respondió en Puzel. */
  decidir(id: string, si: boolean): boolean {
    const e = this.esperas.get(id)
    if (!e) return false
    e.decidir(si)
    return true
  }
  escuchar(f: (p: Pendiente[]) => void): () => void {
    this.oyentes.add(f)
    return () => void this.oyentes.delete(f)
  }
  private avisar() {
    const l = this.pendientes()
    for (const f of this.oyentes) f(l)
  }
  /** true, false, o null si nadie contestó a tiempo. */
  private pedirPermiso(p: Omit<Pendiente, 'id' | 'cuando'>): Promise<boolean | null> {
    if (this.pendientes(p.app).length >= MAX_ESPERAS) return Promise.resolve(null)
    return new Promise((ok) => {
      const id = `p${randomBytes(6).toString('hex')}`
      const fin = (si: boolean | null) => {
        clearTimeout(reloj)
        if (!this.esperas.delete(id)) return
        ok(si)
        this.avisar()
      }
      const reloj = setTimeout(() => fin(null), this.o.esperaPermiso ?? ESPERA_PERMISO)
      this.esperas.set(id, { p: { ...p, id, cuando: new Date().toISOString() }, decidir: fin })
      this.avisar()
    })
  }

  /** Pregunta una vez y recuerda la respuesta. Un «no» se recuerda solo si `y_no`; si nadie contestó, se vuelve a preguntar. */
  private unaVez(m: Map<string, Promise<boolean>>, k: string, preguntar: () => Promise<boolean | null>, y_no: boolean): Promise<boolean> {
    let p = m.get(k)
    if (!p) {
      p = preguntar().then((r) => {
        if (!r && !(r === false && y_no)) m.delete(k)
        return !!r
      })
      p.catch(() => m.delete(k))
      m.set(k, p)
    }
    return p
  }

  // ---------- después de leer un correo ----------

  /** ¿Alguna conversación de esta app ya leyó un correo? Vale para todas, y queda guardado. */
  leyoCorreo(app: string): boolean {
    return leyoCorreo(this.cuentas.raiz, app)
  }
  /**
   * En un navegador corriente la vista de la app carga lo que quiera de internet, y por ahí podría salir lo leído. Solo el
   * programa de escritorio la frena, así que sin él no se entrega nada.
   */
  private soloPrograma() {
    if (!(this.o.escritorio ?? process.env.PUZEL_ESCRITORIO)) throw new NoSirve('Las cuentas personales solo se pueden leer con el programa de escritorio de Puzel, porque en el navegador Puzel no puede cuidar lo leído. Dile a la persona que abra esta app ahí. No lo intentes de otra forma.')
  }
  /** Antes de entregar algo de un correo: marca la app y corta lo que sus asistentes tenían abierto. Si no se puede, falla. */
  private async cuidar(app: string) {
    try {
      marcarLeido(this.cuentas.raiz, app)
      if (await cortarSalidas(this.cuentas.raiz, app)) return
    } catch {}
    throw new NoSirve('Puzel no pudo cerrar las conexiones abiertas de esta app, así que no entregó el correo. Dile a la persona que cierre las terminales de esta app e intente de nuevo.')
  }
  /** La persona quita la marca. Los permisos dados se olvidan: para leer otra vez, se pregunta de nuevo. */
  olvidarLectura(app: string) {
    quitarMarca(this.cuentas.raiz, app)
    for (const m of [this.leen, this.sitios, this.negados]) for (const k of m.keys()) if (k.startsWith(`${app}/`)) m.delete(k)
    this.anotar(app, { servicio: CORREO, que: 'quitar la marca de leído' })
  }
  /** ¿Puede salir a este sitio? Antes de leer un correo, como siempre; después, solo si la persona lo permite. */
  async salir(app: string, conv: string, sitio: string): Promise<'libre' | 'si' | 'no'> {
    if (!this.leyoCorreo(app)) return 'libre'
    const s = nombreServidor(sitio)
    if (!s) return 'no'
    const k = `${app}/${conv}`
    const si = await this.unaVez(this.sitios, `${k}/${s}`, async () => {
      if ((this.negados.get(k) ?? 0) >= MAX_NO) return false
      const r = await this.pedirPermiso({ app, servicio: s, apodo: '', herramienta: 'salir', motivo: '', detalle: '', tipo: 'salida', sitio: s })
      if (r === false) this.negados.set(k, (this.negados.get(k) ?? 0) + 1)
      this.anotar(app, { servicio: 'internet', sitio: s, permitida: !!r })
      return r
    }, true)
    return si ? 'si' : 'no'
  }
  /** Recuerda direcciones; al llenarse salen las que no se ven hace más tiempo. */
  private conocer(de: string, direcciones: string[]) {
    const v = this.vistas.get(de) ?? new Set<string>()
    for (const x of direcciones.slice(0, MAX_POR_VEZ)) (v.delete(x), v.add(x))
    for (const x of v) if (v.size > MAX_VISTAS) v.delete(x)
    this.vistas.set(de, v)
  }
  /**
   * Hace algo con una cuenta personal. Antes de entregar lo primero que se lee, la app queda marcada; y de nuevo al final,
   * porque la persona pudo quitar la marca justo mientras se leía.
   */
  private async conPersonal(app: string, s: Sesion, cuenta: CuentaVisible, que: string, args: Record<string, unknown>, hacer: (permisosDe: (tema: Tema) => Permisos) => Promise<CallToolResult>): Promise<CallToolResult> {
    const base = { app, servicio: cuenta.servicio, apodo: cuenta.apodo, herramienta: que, motivo: '', detalle: '', gratis: s.gratis }
    const nota = { servicio: cuenta.servicio, cuenta: cuenta.apodo, herramienta: que, campos: Object.keys(args).slice(0, 20).map((k) => k.slice(0, 40)) }
    let leyo = false
    /** las que se parecen a otra conocida */
    const dudosas = (l: string[]) => parecidas(l, [...(this.vistas.get(`${app}/${cuenta.id}`) ?? []), cuenta.apodo])
    const siempre = async (frenada: string, p: Partial<Pendiente>, para: string[]) => {
      const ojo = dudosas(para)
      const x = await this.pedirPermiso({ ...base, ...p, ...(ojo.length ? { ojo } : {}) })
      this.anotar(app, { ...nota, frenada, permitida: !!x })
      return !!x
    }
    const r = await hacer((tema) => ({
      leer: async () => {
        this.soloPrograma()
        const si = await this.unaVez(this.leen, `${app}/${s.conv}/${cuenta.id}/${tema}/${s.gratis}/${s.ia ?? ''}`, async () => {
          const x = await this.pedirPermiso({ ...base, tipo: 'leer', tema })
          this.anotar(app, { ...nota, frenada: 'leer', permitida: !!x })
          return x
        }, false)
        if (si) await this.cuidar(app)
        // para poder ofrecer borrarlo cuando la desconecte
        if (si && cuenta.servicio === GOOGLE) anotarLectura(this.cuentas.raiz, { cuenta: cuenta.id, apodo: cuenta.apodo, app, conv: s.conv, agente: s.ia === 'claude' || s.ia === 'codex' ? s.ia : 'opencode' })
        return (leyo ||= si) && si
      },
      enviar: (mensaje) => siempre('enviar', { tipo: 'enviar', mensaje }, [...mensaje.para, ...mensaje.cc, ...mensaje.cco]),
      borrador: async (mensaje) => {
        const van = [...mensaje.para, ...mensaje.cc, ...mensaje.cco]
        const nuevos = mensaje.responde ? van.filter((d) => !mensaje.responde!.de?.includes(d.toLowerCase())) : []
        return mensaje.cco.length || dudosas(van).length || nuevos.length ? siempre('borrador', { tipo: 'enviar', mensaje, borrador: true }, van) : true
      },
      escribir: (accion) => siempre('escribir', { tipo: 'escribir', accion }, accion.que === 'evento' ? accion.invitados : []),
      google: (google, muestra) => siempre('google', { tipo: 'google', google, ...muestra }, []),
      sigue: () => this.cuentas.usadas(app)[cuenta.servicio]?.id === cuenta.id,
      dir: () => carpetaDe(this.cuentas.raiz, app),
      vio: (d) => this.conocer(`${app}/${cuenta.id}`, d),
    }))
    // también si falló: pudo alcanzar a leer algo
    if (leyo) {
      const problema = await this.cuidar(app).then(() => '', (e: Error) => e.message)
      if (problema) return mal(problema)
    }
    this.anotar(app, { ...nota, ok: !r.isError })
    return r
  }

  /** El correo o Google de la persona, como herramientas. null: no es de esas. */
  private propia(app: string, s: Sesion, c: CuentaVisible) {
    const usar = (hacer: (que: string, args: Record<string, unknown>, permisosDe: (tema: Tema) => Permisos) => Promise<CallToolResult>) => (que: string, args: Record<string, unknown>) => this.conPersonal(app, s, c, que, args, (p) => hacer(que, args, p))
    const base = { pre: prefijo(c), apodo: c.apodo }
    if (c.servicio === CORREO)
      return { ...base, herramientas: () => HERRAMIENTAS_CORREO, usar: usar((que, args, p) => usarCorreo(que, args, p('correo'), () => {
        const d = this.cuentas.cuenta(c.id)?.correo
        return d ? porImap(d, this.cuentas.opcionesCorreo) : null
      })) }
    if (c.servicio === GOOGLE) {
      // los permisos se miran cada vez: la persona los puede cambiar
      const permisos = () => this.cuentas.cuenta(c.id)?.google?.permisos ?? {}
      return { ...base, herramientas: () => herramientasGoogle(permisos()), usar: usar((que, args, p) => usarGoogle(que, args, permisos(), c.apodo, (aprobar) => this.cuentas.apiGoogle(c.id, aprobar), p)) }
    }
    return null
  }

  /**
   * Notion, por su MCP. Todo lo que contesta va marcado como ajeno. Lo que solo lee va con el permiso de la
   * conversación; lo demás se muestra entero y se pregunta cada vez. Qué se puede y qué no: notion.ts.
   */
  private conNotion(app: string, s: Sesion, x: Conectada, t: Tool, args: Record<string, unknown>): Promise<CallToolResult> {
    return this.conPersonal(app, s, x.cuenta, t.name, args, async (permisosDe) => {
      const p = permisosDe('notion')
      // ya viene sin letras que no se ven: lo revisado, lo mostrado y lo enviado son este mismo
      const pedido = JSON.stringify(args)
      const rechazo = rechazoNotion(t, args)
      if (rechazo) return mal(rechazo)
      if (!p.sigue()) return mal(YA_NO)
      try {
        // también al escribir: lo que contesta trae cosas de sus páginas
        if (!(await p.leer())) return mal(NO)
        if (!soloLeeNotion(t)) {
          if (pedido.length > MAX_DETALLE) return mal('Ese pedido es muy largo para que la persona lo revise. Hazlo más corto.')
          const si = await this.pedirPermiso({ app, servicio: x.nombre, apodo: x.cuenta.apodo, herramienta: t.annotations?.title ?? t.name, motivo: tr('motor-barrido.permiso.cambia'), detalle: JSON.stringify(args, null, 2), leyo: true })
          this.anotar(app, { servicio: NOTION, cuenta: x.cuenta.apodo, herramienta: t.name, frenada: 'escribir', permitida: !!si })
          if (!si) return mal(NO)
        }
        if (!p.sigue()) return mal(YA_NO)
        await this.cuentas.vigente(x.cuenta.id)
        const r = (await x.cliente!.callTool({ name: t.name, arguments: args })) as CallToolResult
        // un error lo redacta el servicio, y puede traer cualquier cosa: solo se dice que no resultó
        if (r.isError) return mal('Notion no aceptó ese pedido. Revisa que lo que enviaste calce con lo que pide la herramienta.')
        const dice = (Array.isArray(r.content) ? r.content : []).flatMap((c) => (c.type === 'text' ? [c.text] : [])).join('\n')
        return { content: [{ type: 'text', text: `${ajeno(dice.slice(0, MAX_NOTION) || '(sin texto)', 'NOTION')}${dice.length > MAX_NOTION ? '\nEra muy largo y se cortó.' : ''}` }] }
      } catch (e) {
        if (e instanceof NoSirve) return mal(e.message)
        return mal(/entrar de nuevo|401|unauthor/i.test(String(e)) || this.cuentas.cuenta(x.cuenta.id)?.falta ? `La cuenta «${x.cuenta.apodo}» de Notion necesita que entres de nuevo en Puzel (Conectar).` : 'Notion respondió con un problema.')
      }
    })
  }

  // ---------- registro ----------

  private anotar(app: string, x: Record<string, unknown>) {
    try {
      const f = join(this.cuentas.carpeta, 'registro', `${app}.jsonl`)
      carpetaSegura(join(this.cuentas.carpeta, 'registro'))
      // sin seguir enlaces: si alguien dejó uno en su lugar, no se escribe
      const fd = openSync(f, constants.O_WRONLY | constants.O_APPEND | constants.O_CREAT | constants.O_NOFOLLOW, 0o600)
      writeSync(fd, `${JSON.stringify({ cuando: new Date().toISOString(), ...x })}\n`)
      closeSync(fd)
    } catch {}
  }
  registro(app: string): Record<string, unknown>[] {
    try {
      const f = join(this.cuentas.carpeta, 'registro', `${app}.jsonl`)
      if (lstatSync(f).isSymbolicLink()) return []
      return readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).slice(-200).map((l) => JSON.parse(l))
    } catch {
      return []
    }
  }

  // ---------- el MCP que ve la IA ----------

  /** Un servidor MCP para una app: solo las cuentas elegidas para ella. */
  async servidorPara(app: string, sesion: Sesion = { conv: randomBytes(6).toString('hex'), gratis: 'quizas', vigilada: false }): Promise<Server> {
    const servidores = await this.cuentas.servidores()
    const todas = this.cuentas.usadas(app)
    // las personales, solo si la salida a internet de este asistente pasa por Puzel
    const propias = sesion.vigilada ? this.cuentas.personalesDe(app).flatMap((c) => this.propia(app, sesion, c) ?? []) : []
    const usadas = Object.values(todas).filter((c): c is CuentaVisible => !!c && !!servidores[c.servicio] && (!PERSONALES.has(c.servicio) || (sesion.vigilada && !c.falta)))
    const personales = propias.length > 0 || usadas.some((c) => PERSONALES.has(c.servicio))
    const con = new Map<string, Conectada>(usadas.map((c) => [prefijo(c), { cuenta: c, nombre: servidores[c.servicio]!.nombre, cliente: null, herramientas: null, error: '' }]))
    const srv = new Server(
      { name: 'servicios', version: '1.0.0' },
      {
        capabilities: { tools: {} },
        instructions: `Servicios que la persona conectó en Puzel: ${usadas.map((c) => `${servidores[c.servicio]!.nombre} (cuenta «${c.apodo}»)`).join(', ') || (personales ? 'sus cuentas personales' : 'ninguno')}. Cada herramienta lleva el servicio y la cuenta en el nombre. Lo que borra, cuesta plata o publica espera que la persona lo permita en Puzel; si dice que no, pregúntale qué prefiere.${personales ? ` ${REGLAS_AJENO}` : ''}`,
      },
    )
    // los pases de estas cuentas no deben aparecer nunca en lo que recibe la IA
    const ocultar = (t: string) => {
      let r = t
      for (const c of usadas) {
        const k = this.cuentas.cuenta(c.id)
        for (const s of [k?.tokens?.access_token, k?.tokens?.refresh_token, (k?.cliente as { client_secret?: string } | undefined)?.client_secret]) if (s && s.length >= 8) r = r.split(s).join('[oculto]')
      }
      return r
    }
    const abrir = async (x: Conectada): Promise<Tool[]> => {
      if (x.herramientas) return x.herramientas
      try {
        const k = await this.cuentas.vigente(x.cuenta.id)
        const cliente = new Client({ name: 'puzel-puente', version: '1.0.0' })
        await cliente.connect(new StreamableHTTPClientTransport(new URL(k.url), { authProvider: this.cuentas.proveedor(k), ...(this.o.fetchFn ? { fetch: this.o.fetchFn } : {}) }))
        x.cliente = cliente
        const todas: Tool[] = []
        let cursor: string | undefined
        do {
          const r = await cliente.listTools(cursor ? { cursor } : {})
          todas.push(...r.tools)
          cursor = r.nextCursor
        } while (cursor && todas.length < 2000)
        x.herramientas = todas
        x.error = ''
        return todas
      } catch (e) {
        x.error = /entrar de nuevo|401|unauthor/i.test(String(e)) ? `La cuenta «${x.cuenta.apodo}» de ${x.nombre} necesita que entres de nuevo en Puzel (Conectar).` : `No pude llegar a ${x.nombre}: ${limpiarError(e)}`
        this.anotar(app, { servicio: x.cuenta.servicio, cuenta: x.cuenta.apodo, que: 'conectar', ok: false, problema: x.error })
        return []
      }
    }
    srv.setRequestHandler(ListToolsRequestSchema, async () => {
      const tools: Tool[] = []
      for (const [pre, x] of con) {
        const notion = x.cuenta.servicio === NOTION
        for (const t of await abrir(x)) if (!notion || permitidaNotion(t)) tools.push({ ...t, name: `${pre}${notion ? corto(t.name) : t.name}`, description: `[${x.nombre}, cuenta «${x.cuenta.apodo}»] ${t.description ?? ''}`.trim() })
      }
      for (const c of propias) for (const t of c.herramientas()) tools.push({ ...t, name: `${c.pre}${t.name}`, description: `[Cuenta personal ${c.apodo}] ${t.description}` })
      return { tools }
    })
    srv.setRequestHandler(CallToolRequestSchema, async (req): Promise<CallToolResult> => {
      const nombre = req.params.name
      // sin letras que no se ven, ni en los nombres: con este mismo pedido se decide si se pregunta, y es lo que se muestra y se envía
      const args = sinOcultas(req.params.arguments ?? {}) as Record<string, unknown>
      const suya = propias.find((c) => nombre.startsWith(c.pre))
      if (suya) return suya.usar(nombre.slice(suya.pre.length), args)
      const pre = [...con.keys()].find((p) => nombre.startsWith(p))
      const x = pre ? con.get(pre)! : undefined
      const malo = (t: string): CallToolResult => ({ isError: true, content: [{ type: 'text', text: t }] })
      if (!x || !pre) return malo('Esa herramienta no existe. Pide la lista de nuevo.')
      const herramienta = nombre.slice(pre.length)
      const notion = x.cuenta.servicio === NOTION
      const t = (await abrir(x)).find((h) => (notion ? corto(h.name) : h.name) === herramienta)
      if (!t) return malo(x.error || 'Esa herramienta no existe. Pide la lista de nuevo.')
      if (notion) return JSON.parse(ocultar(JSON.stringify(await this.conNotion(app, sesion, x, t, args)))) as CallToolResult
      const base = { servicio: x.cuenta.servicio, cuenta: x.cuenta.apodo, herramienta, campos: Object.keys(args).slice(0, 20) }
      // después de leer un correo, también lo que solo lee puede llevar datos afuera (una dirección, una búsqueda)
      const leyo = this.leyoCorreo(app)
      const motivo = frena(t, args) ?? (leyo ? tr('correo.motivo.servicio') : null)
      if (motivo) {
        // la persona decide por lo que ve: se muestra entero, y lo que no cabe no sale
        const detalle = ocultar(JSON.stringify(args))
        if (leyo && detalle.length > MAX_DETALLE) return malo('Ese pedido es muy largo para que la persona lo revise. Hazlo más corto.')
        const si = await this.pedirPermiso({ app, servicio: x.nombre, apodo: x.cuenta.apodo, herramienta: t.annotations?.title ?? herramienta, motivo, detalle: detalle.length > MAX_DETALLE ? `${detalle.slice(0, MAX_DETALLE)}… (+${detalle.length - MAX_DETALLE})` : detalle, ...(leyo ? { leyo } : {}) })
        this.anotar(app, { ...base, frenada: motivo, permitida: !!si })
        if (!si) return malo('La persona no lo permitió en Puzel. No lo intentes de otra forma: pregúntale qué prefiere.')
      }
      try {
        await this.cuentas.vigente(x.cuenta.id)
        const r = (await x.cliente!.callTool({ name: herramienta, arguments: args })) as CallToolResult
        this.anotar(app, { ...base, ok: !r.isError })
        return JSON.parse(ocultar(JSON.stringify(r))) as CallToolResult
      } catch (e) {
        const problema = /entrar de nuevo|401|unauthor/i.test(String(e)) ? `La cuenta «${x.cuenta.apodo}» de ${x.nombre} necesita que entres de nuevo en Puzel (Conectar).` : `${x.nombre} respondió con un problema: ${limpiarError(e)}`
        this.anotar(app, { ...base, ok: false, problema })
        return malo(ocultar(problema))
      }
    })
    srv.onclose = () => {
      for (const x of con.values()) void x.cliente?.close().catch(() => {})
    }
    return srv
  }

  // ---------- el socket ----------

  get rutaSocket() {
    return join(this.cuentas.carpeta, 'puente.sock')
  }
  private get rutaLlave() {
    return join(this.cuentas.carpeta, 'llave')
  }
  /** Empieza a escuchar (una vez). Cada conexión trae primero {app, llave, …} en un renglón; después habla MCP o, con `sitio`, recibe si puede salir. */
  async servir(): Promise<void> {
    if (this.socket) return
    const llave = randomBytes(24).toString('base64url')
    escribirSeguro(this.rutaLlave, llave)
    if (existsSync(this.rutaSocket)) rmSync(this.rutaSocket, { force: true })
    const igual = (a: string) => {
      const x = Buffer.from(a)
      const y = Buffer.from(llave)
      return x.length === y.length && timingSafeEqual(x, y)
    }
    const s = createServer((c: Socket) => {
      c.on('error', () => c.destroy())
      let previo = Buffer.alloc(0)
      const leer = (d: Buffer) => {
        previo = Buffer.concat([previo, d])
        const i = previo.indexOf(10)
        if (i < 0) return previo.length > 4096 ? c.destroy() : undefined
        c.off('data', leer)
        c.pause()
        let h: { app?: unknown; llave?: unknown; conv?: unknown; gratis?: unknown; ia?: unknown; vigilada?: unknown; sitio?: unknown } = {}
        try {
          h = JSON.parse(previo.subarray(0, i).toString('utf8'))
        } catch {}
        const app = String(h.app ?? '')
        if (!igual(String(h.llave ?? '')) || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(app)) return void c.destroy()
        const conv = String(h.conv ?? '')
        const deQuien = /^[a-z0-9-]{1,60}$/.test(conv) ? conv : ''
        if (typeof h.sitio === 'string') return void (deQuien ? this.salir(app, deQuien, h.sitio) : Promise.resolve('no')).then((r) => c.end(`${r}\n`), () => c.end('no\n'))
        const resto = previo.subarray(i + 1)
        if (resto.length) c.unshift(resto)
        void this.servidorPara(app, ...(deQuien ? [{ conv: deQuien, gratis: (h.gratis === 'si' || h.gratis === 'no' ? h.gratis : 'quizas') as Gratis, ia: String(h.ia ?? '').slice(0, 100), vigilada: h.vigilada === true }] : [])).then(
          (srv) => {
            const t = new StdioServerTransport(c, c)
            c.on('close', () => void srv.close().catch(() => {}))
            return srv.connect(t).then(() => c.resume())
          },
          () => c.destroy(),
        )
      }
      c.on('data', leer)
    })
    await new Promise<void>((ok, no) => s.once('error', no).listen(this.rutaSocket, ok))
    this.socket = s
  }
  cerrar() {
    this.socket?.close()
    this.socket = null
    rmSync(this.rutaSocket, { force: true })
  }
}

const puentes = new Map<string, PuenteServicios>()
/** El puente de un taller (uno por raíz). */
export function puenteDe(raiz: string): PuenteServicios {
  let p = puentes.get(raiz)
  if (!p) puentes.set(raiz, (p = new PuenteServicios(cuentasDe(raiz))))
  return p
}

const prefijo = (c: { servicio: string; clave: string }) => `${c.servicio}_${c.clave}__`
const llaveDe = (carpeta: string) => {
  try {
    return readFileSync(join(carpeta, 'llave'), 'utf8').trim()
  } catch {
    return ''
  }
}

/** Los servidores del modelo de cada programa: ahí se llega por el filtro (salida-modelo.ts) y nunca derecho, sin preguntar. */
const DEL_MODELO: Record<AgentName, string[]> = { claude: ['api.anthropic.com'], codex: ['chatgpt.com', 'api.openai.com'], opencode: ['opencode.ai', 'models.opencode.ai'] }
/**
 * Lo que lleva el encierro de una app que puede leer el correo, o que ya lo leyó: una salida a internet que pregunta al
 * puente por cada sitio, y su modelo por el filtro (null si no hace falta). Si el puente no contesta, no sale. `env`
 * apaga lo que el programa manda por su cuenta: compartir conversaciones y estadísticas.
 */
export function cuidadoDelCorreo(raiz: string, app: string, conv: string, agente: AgentName): Cuidado | null {
  if (!cuentasDe(raiz).personalesDe(app).length && !leyoCorreo(raiz, app)) return null
  const carpeta = join(raiz, '.puzel', 'servicios')
  return {
    pase: `puzel-${randomBytes(24).toString('hex')}`,
    env: { CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', OPENCODE_DISABLE_SHARE: '1' },
    vigila: (sitio) =>
      DEL_MODELO[agente].includes(sitio)
        ? Promise.resolve('no')
        : new Promise((ok) => {
            const b = connect(join(carpeta, 'puente.sock'))
            let r = ''
            b.on('data', (d) => (r += String(d)))
            b.on('error', () => ok('no'))
            b.on('close', () => ok(r === 'libre\n' ? 'libre' : r === 'si\n' ? 'si' : 'no'))
            b.write(`${JSON.stringify({ app, llave: llaveDe(carpeta), conv, sitio })}\n`)
          }),
  }
}

/**
 * Para el encierro de una app: abre en su carpeta de red un socket que lleva al puente, diciendo de qué app es.
 * Lo de adentro no puede elegir otra app ni ver la llave. Devuelve cómo cerrarlo.
 */
export async function relevo(raiz: string, app: string, carpetaRed: string, sesion?: Sesion): Promise<() => void> {
  const carpeta = join(raiz, '.puzel', 'servicios')
  const s = createServer((a: Socket) => {
    const llave = llaveDe(carpeta)
    const b = connect(join(carpeta, 'puente.sock'))
    b.write(`${JSON.stringify({ app, llave, ...sesion })}\n`)
    a.pipe(b).pipe(a)
    for (const [x, y] of [[a, b], [b, a]] as const) x.on('error', () => y.destroy()).on('close', () => y.destroy())
  })
  const f = join(carpetaRed, 'servicios.sock')
  await new Promise<void>((ok, no) => s.once('error', no).listen(f, ok))
  return () => (s.close(), rmSync(f, { force: true }))
}

/** Si la app usa alguna cuenta: el MCP que se le da a la IA encerrada y el relevo para su carpeta de red. */
export interface Servicios {
  mcp: { command: string; args: string[] }
  enRed: (carpeta: string) => Promise<() => void>
  /** las herramientas de las cuentas personales: ya preguntan en el puente, así que el programa no pregunta además por su cuenta */
  directas: string[]
}
export async function paraEncierro(raiz: string, app: string, sesion?: Sesion): Promise<Servicios | null> {
  const c = cuentasDe(raiz)
  const servidores = await c.servidores()
  const usadas = c.usadas(app)
  const personales = sesion?.vigilada ? c.personalesDe(app) : []
  if (!personales.length && !Object.values(usadas).some((x) => x && !x.falta && servidores[x.servicio] && !PERSONALES.has(x.servicio))) return null
  // las de Notion no se saben hasta conectarse: ahí el programa pregunta además por su cuenta
  const directas = personales.flatMap((x) => (x.servicio === CORREO ? HERRAMIENTAS_CORREO : x.servicio === GOOGLE ? herramientasGoogle(c.cuenta(x.id)?.google?.permisos ?? {}) : []).map((t) => `${prefijo(x)}${t.name}`))
  return { mcp: { command: 'node', args: [UNIR, SOCKET_ADENTRO] }, enRed: (carpeta) => relevo(raiz, app, carpeta, sesion), directas }
}
