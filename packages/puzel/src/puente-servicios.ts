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
import { carpetaSegura, cuentasDe, escribirSeguro, limpiarError, type CuentasServicios, type CuentaVisible } from './servicios-cuentas'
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
}
interface Espera { p: Pendiente; decidir: (si: boolean) => void }

interface Conectada { cuenta: CuentaVisible; nombre: string; cliente: Client | null; herramientas: Tool[] | null; error: string }

export class PuenteServicios {
  private esperas = new Map<string, Espera>()
  private oyentes = new Set<(p: Pendiente[]) => void>()
  private socket: ServidorRed | null = null
  constructor(
    readonly cuentas: CuentasServicios,
    private readonly o: { esperaPermiso?: number; fetchFn?: typeof fetch } = {},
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
  private pedirPermiso(p: Omit<Pendiente, 'id' | 'cuando'>): Promise<boolean> {
    return new Promise((ok) => {
      const id = `p${randomBytes(6).toString('hex')}`
      const fin = (si: boolean) => {
        clearTimeout(reloj)
        if (!this.esperas.delete(id)) return
        ok(si)
        this.avisar()
      }
      const reloj = setTimeout(() => fin(false), this.o.esperaPermiso ?? ESPERA_PERMISO)
      this.esperas.set(id, { p: { ...p, id, cuando: new Date().toISOString() }, decidir: fin })
      this.avisar()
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
  async servidorPara(app: string): Promise<Server> {
    const servidores = await this.cuentas.servidores()
    const usadas = Object.values(this.cuentas.usadas(app)).filter((c): c is CuentaVisible => !!c && !!servidores[c.servicio])
    const con = new Map<string, Conectada>(usadas.map((c) => [`${c.servicio}_${c.clave}__`, { cuenta: c, nombre: servidores[c.servicio]!.nombre, cliente: null, herramientas: null, error: '' }]))
    const srv = new Server(
      { name: 'servicios', version: '1.0.0' },
      {
        capabilities: { tools: {} },
        instructions: `Servicios que la persona conectó en Puzel: ${usadas.map((c) => `${servidores[c.servicio]!.nombre} (cuenta «${c.apodo}»)`).join(', ') || 'ninguno'}. Cada herramienta lleva el servicio y la cuenta en el nombre. Lo que borra, cuesta plata o publica espera que la persona lo permita en Puzel; si dice que no, pregúntale qué prefiere.`,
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
        for (const t of await abrir(x)) tools.push({ ...t, name: `${pre}${t.name}`, description: `[${x.nombre}, cuenta «${x.cuenta.apodo}»] ${t.description ?? ''}`.trim() })
      }
      return { tools }
    })
    srv.setRequestHandler(CallToolRequestSchema, async (req): Promise<CallToolResult> => {
      const nombre = req.params.name
      const args = (req.params.arguments ?? {}) as Record<string, unknown>
      const pre = [...con.keys()].find((p) => nombre.startsWith(p))
      const x = pre ? con.get(pre)! : undefined
      const malo = (t: string): CallToolResult => ({ isError: true, content: [{ type: 'text', text: t }] })
      if (!x || !pre) return malo('Esa herramienta no existe. Pide la lista de nuevo.')
      const herramienta = nombre.slice(pre.length)
      const t = (await abrir(x)).find((h) => h.name === herramienta)
      if (!t) return malo(x.error || 'Esa herramienta no existe. Pide la lista de nuevo.')
      const base = { servicio: x.cuenta.servicio, cuenta: x.cuenta.apodo, herramienta, campos: Object.keys(args).slice(0, 20) }
      const motivo = frena(t, args)
      if (motivo) {
        const si = await this.pedirPermiso({ app, servicio: x.nombre, apodo: x.cuenta.apodo, herramienta: t.annotations?.title ?? herramienta, motivo, detalle: ocultar(JSON.stringify(args)).slice(0, 400) })
        this.anotar(app, { ...base, frenada: motivo, permitida: si })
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
  /** Empieza a escuchar (una vez). Cada conexión trae primero {app, llave} en un renglón; después habla MCP. */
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
        let h: { app?: unknown; llave?: unknown } = {}
        try {
          h = JSON.parse(previo.subarray(0, i).toString('utf8'))
        } catch {}
        const app = String(h.app ?? '')
        if (!igual(String(h.llave ?? '')) || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(app)) return void c.destroy()
        const resto = previo.subarray(i + 1)
        if (resto.length) c.unshift(resto)
        void this.servidorPara(app).then(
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

/**
 * Para el encierro de una app: abre en su carpeta de red un socket que lleva al puente, diciendo de qué app es.
 * Lo de adentro no puede elegir otra app ni ver la llave. Devuelve cómo cerrarlo.
 */
export async function relevo(raiz: string, app: string, carpetaRed: string): Promise<() => void> {
  const carpeta = join(raiz, '.puzel', 'servicios')
  const s = createServer((a: Socket) => {
    let llave = ''
    try {
      llave = readFileSync(join(carpeta, 'llave'), 'utf8').trim()
    } catch {}
    const b = connect(join(carpeta, 'puente.sock'))
    b.write(`${JSON.stringify({ app, llave })}\n`)
    a.pipe(b).pipe(a)
    for (const [x, y] of [[a, b], [b, a]] as const) x.on('error', () => y.destroy()).on('close', () => y.destroy())
  })
  const f = join(carpetaRed, 'servicios.sock')
  await new Promise<void>((ok, no) => s.once('error', no).listen(f, ok))
  return () => (s.close(), rmSync(f, { force: true }))
}

/** Si la app usa alguna cuenta: el MCP que se le da a la IA encerrada y el relevo para su carpeta de red. */
export async function paraEncierro(raiz: string, app: string): Promise<{ mcp: { command: string; args: string[] }; enRed: (carpeta: string) => Promise<() => void> } | null> {
  const c = cuentasDe(raiz)
  const servidores = await c.servidores()
  if (!Object.values(c.usadas(app)).some((x) => x && !x.falta && servidores[x.servicio])) return null
  return { mcp: { command: 'node', args: [UNIR, SOCKET_ADENTRO] }, enRed: (carpeta) => relevo(raiz, app, carpeta) }
}
