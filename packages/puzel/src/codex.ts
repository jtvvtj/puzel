/**
 * Codex con la cuenta de ChatGPT de la persona. Puzel habla con `codex app-server`, la misma conexión que usa su extensión
 * de VS Code (un mensaje JSON por renglón: https://learn.chatgpt.com/docs/app-server).
 *
 * La sesión: `~/.codex/auth.json` trae un pase corto (días) y otro que sirve para renovarla. Al encierro entra solo el
 * corto, por la entrada del programa y sin quedar en ningún archivo. Si se vence, lo renueva el Codex de la persona, afuera.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { accessSync, constants, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { t as tr } from './idioma'
import type { Modelo } from './modelos'
import { DIRECCION_MODELO } from './salida-modelo'

export const QUIEN = { name: 'puzel', title: 'Puzel', version: '1' }
/** El encierro es el de Puzel: Codex no arma otro adentro. */
export const CAJA = { type: 'externalSandbox', networkAccess: 'enabled' } as const

/** Codex mira el código con comandos, y no se le pueden quitar: cuando solo viene a leer, llega únicamente a los servidores de su modelo. */
export const RED_CODEX = ['chatgpt.com', 'api.openai.com']

const casaDe = (env: NodeJS.ProcessEnv = process.env) => env.CODEX_HOME || join(env.HOME ?? homedir(), '.codex')

/** pnpm no deja un enlace sino un guion de shell que llama al de Codex: se sigue hasta ese. */
function deVerdad(f: string): string {
  try {
    if (statSync(f).size > 20_000) return f
    const t = readFileSync(f, 'utf8')
    if (!/^#!.*\b(ba|da|z)?sh\b/.test(t)) return f
    const m = /"([^"\n]*@openai\/codex\/bin\/codex(?:\.js)?)"/.exec(t)?.[1]?.replace(/^\$(\{basedir\}|basedir)/, dirname(f))
    return m && existsSync(m) ? realpathSync(m) : f
  } catch {
    return f
  }
}
/**
 * El programa de verdad y la carpeta con lo que necesita al lado. `codex` instalado con npm es un guion que busca el
 * programa entre sus paquetes: adentro del encierro no lo encontraría.
 */
export function programaCodex(path = process.env.PATH ?? ''): { exe: string; carpeta: string } | null {
  for (const d of path.split(delimiter)) {
    const f = join(d, 'codex')
    try {
      accessSync(f, constants.X_OK)
      if (!statSync(f).isFile()) continue
    } catch {
      continue
    }
    const real = deVerdad(realpathSync(f))
    try {
      const raiz = dirname(createRequire(real).resolve(`@openai/codex-linux-${process.arch}/package.json`))
      const carpeta = join(raiz, 'vendor', `${process.arch === 'arm64' ? 'aarch64' : 'x86_64'}-unknown-linux-musl`)
      const exe = join(carpeta, 'bin', 'codex')
      if (existsSync(exe)) return { exe, carpeta }
    } catch {}
    return { exe: real, carpeta: real }
  }
  return null
}

/** Su configuración adentro: sin lo que Puzel no usa (cada cosa alarga el pedido) y sin obedecer lo que traiga la carpeta. */
export function configCodex(dir: string, alFiltro = false): string {
  const fuera = ['apps', 'browser_use', 'browser_use_external', 'computer_use', 'goals', 'hooks', 'image_generation', 'in_app_browser', 'plugins', 'remote_plugin', 'skill_mcp_dependency_install', 'tool_suggest', 'daemon_auto_start', 'daemon_updates']
  return [
    'check_for_update_on_startup = false',
    'project_doc_max_bytes = 0',
    // con acceso al correo, el modelo se alcanza solo por el filtro de Puzel (salida-modelo.ts)
    ...(alFiltro ? [`openai_base_url = "${DIRECCION_MODELO}/codex"`, `chatgpt_base_url = "${DIRECCION_MODELO}/"`, 'web_search = "disabled"'] : []),
    // ni la clave de API de quien entra con una: se queda en memoria
    'cli_auth_credentials_store = "ephemeral"',
    '[analytics]', 'enabled = false',
    '[history]', 'persistence = "none"',
    '[features]', ...fuera.map((f) => `${f} = false`), ...(alFiltro ? ['enable_request_compression = false'] : []),
    // las habilidades que trae la carpeta se ofrecían igual, aunque no sea de confianza; y cada ayudante gasta cupo aparte
    '[skills]', 'include_instructions = false',
    '[agents]', 'enabled = false',
    `[projects.${JSON.stringify(dir)}]`, 'trust_level = "untrusted"', '',
  ].join('\n')
}

export interface Entrada { type: 'chatgptAuthTokens'; accessToken: string; chatgptAccountId: string; chatgptPlanType: string | null }
const sinSesion = () => new Error(tr('chat.codex.sin_sesion'))
function guardada(env: NodeJS.ProcessEnv): any {
  try {
    return JSON.parse(readFileSync(join(casaDe(env), 'auth.json'), 'utf8'))
  } catch {
    return null
  }
}
function delPase(jwt: string): { vence: number; plan: string | null } {
  try {
    const c = JSON.parse(Buffer.from(jwt.split('.')[1]!, 'base64url').toString()) as Record<string, any>
    return { vence: Number(c.exp) * 1000 || 0, plan: c['https://api.openai.com/auth']?.chatgpt_plan_type ?? null }
  } catch {
    return { vence: 0, plan: null }
  }
}
/** Todo lo secreto de la sesión, para no mostrarlo nunca en un mensaje. */
export function clavesCodex(env: NodeJS.ProcessEnv = process.env): string[] {
  const a = guardada(env)
  return [a?.OPENAI_API_KEY, a?.tokens?.access_token, a?.tokens?.refresh_token, a?.tokens?.id_token, env.OPENAI_API_KEY].filter((x): x is string => typeof x === 'string' && x.length > 5)
}
/** Con qué entra. `renovar`: el pase no sirvió; se pide otro aunque no parezca vencido. */
const renovando = new Map<string, Promise<unknown>>()
export async function entradaCodex(renovar = false, env: NodeJS.ProcessEnv = process.env): Promise<Entrada> {
  let a = guardada(env)
  if (typeof a?.tokens?.access_token !== 'string') {
    // con clave de API se cobra por uso y Codex no dice cuánto: Puzel no podría cuidar el gasto
    throw typeof a?.OPENAI_API_KEY === 'string' && a.OPENAI_API_KEY ? new Error(tr('chat.codex.solo_cuenta')) : sinSesion()
  }
  // un trabajo largo no puede quedarse sin pase a la mitad
  if (renovar || delPase(a.tokens.access_token).vence < Date.now() + 3 * 3_600_000) {
    const casa = casaDe(env)
    // dos trabajos a la vez comparten la renovación: el pase que renueva sirve una sola vez
    const p = renovando.get(casa) ?? afuera((c) => c.pide('account/read', { refreshToken: true }), env).finally(() => renovando.delete(casa))
    renovando.set(casa, p)
    const mal = await p.then(() => null, (e: unknown) => String(e instanceof Error ? e.message : e))
    const b = guardada(env)
    const sirve = typeof b?.tokens?.access_token === 'string' && delPase(b.tokens.access_token).vence > Date.now() + 60_000 && !(renovar && b.tokens.access_token === a.tokens.access_token)
    // sin internet no es lo mismo que sin sesión: entrar de nuevo no lo arregla
    if (!sirve && mal !== null && !/\b(40[013])\b|unauthori[sz]ed|invalid|expired|revoked|reused|log ?in|sign ?in/i.test(mal)) throw new Error(tr('taller.aviso.falla_red'))
    if (!sirve) throw sinSesion()
    a = b
  }
  return { type: 'chatgptAuthTokens', accessToken: a.tokens.access_token, chatgptAccountId: String(a.tokens.account_id ?? ''), chatgptPlanType: delPase(a.tokens.access_token).plan }
}

/** Un pase con la forma de uno de verdad, para el encierro: solo le sirve al filtro de esa sesión, que pone el verdadero. */
export function entradaDeMentira(e: Entrada, pase: string): Entrada {
  const parte = (x: object) => Buffer.from(JSON.stringify(x)).toString('base64url')
  const claims = { exp: Math.floor(Date.now() / 1000) + 30 * 86_400, 'https://api.openai.com/auth': { chatgpt_plan_type: e.chatgptPlanType, chatgpt_account_id: 'puzel' } }
  return { ...e, accessToken: `${parte({ alg: 'none' })}.${parte(claims)}.${pase}`, chatgptAccountId: 'puzel' }
}

export interface Pedido { id: number | string; method: string; params: any }
/** La conversación con `codex app-server`: pedir y esperar respuesta, contestar lo que él pide y oír lo que cuenta. */
export class ClienteCodex {
  private n = 0
  private espera = new Map<number, { ok: (x: any) => void; no: (e: Error) => void; reloj: ReturnType<typeof setTimeout> }>()
  private cerrado = false
  constructor(private h: ChildProcess, o: { alAvisar?: (method: string, params: any) => void; alPedir?: (p: Pedido) => void } = {}) {
    createInterface({ input: h.stdout! }).on('line', (l) => {
      let m: any
      try {
        m = JSON.parse(l)
      } catch {
        return
      }
      if (!m || typeof m !== 'object') return
      if (typeof m.method === 'string') return void (m.id === undefined ? o.alAvisar?.(m.method, m.params ?? {}) : o.alPedir ? o.alPedir({ id: m.id, method: m.method, params: m.params ?? {} }) : this.rechaza(m.id))
      const e = this.espera.get(m.id)
      if (!e) return
      this.espera.delete(m.id)
      clearTimeout(e.reloj)
      if (m.error) e.no(new Error(String(m.error.message ?? 'error')))
      else e.ok(m.result)
    })
    h.stdin!.on('error', () => {})
    const fin = () => {
      this.cerrado = true
      for (const e of this.espera.values()) (clearTimeout(e.reloj), e.no(new Error(tr('chat.codex.se_cerro'))))
      this.espera.clear()
    }
    h.on('close', fin)
    h.on('error', fin)
  }
  private manda(x: object) {
    if (!this.cerrado && this.h.stdin!.writable) this.h.stdin!.write(`${JSON.stringify(x)}\n`)
  }
  pide(method: string, params: object | null = {}, tope = 60_000): Promise<any> {
    if (this.cerrado) return Promise.reject(new Error(tr('chat.codex.se_cerro')))
    return new Promise((ok, no) => {
      const id = ++this.n
      const reloj = setTimeout(() => (this.espera.delete(id), no(new Error(tr('chat.codex.no_responde')))), tope)
      this.espera.set(id, { ok, no, reloj })
      this.manda({ id, method, params })
    })
  }
  contesta(id: number | string, result: object) {
    this.manda({ id, result })
  }
  /** Algo que Puzel no sabe contestar: se dice que no, para que no quede esperando. */
  rechaza(id: number | string) {
    this.manda({ id, error: { code: -32601, message: 'no soportado' } })
  }
  async saluda() {
    await this.pide('initialize', { clientInfo: QUIEN, capabilities: { experimentalApi: true } })
    this.manda({ method: 'initialized' })
  }
}

/** Una pregunta rápida al Codex de la persona, con su sesión y fuera del encierro: no abre ninguna carpeta ni corre nada. */
async function afuera<T>(f: (c: ClienteCodex) => Promise<T>, env: NodeJS.ProcessEnv = process.env): Promise<T> {
  const p = programaCodex(env.PATH)
  if (!p) throw new Error(tr('motor-barrido.encierro.sin_programa', { nombre: 'Codex' }))
  const vacia = mkdtempSync(join(tmpdir(), 'puzel-codex-'))
  const pasa = Object.fromEntries(Object.entries(env).filter((x): x is [string, string] => x[1] !== undefined && /^(PATH|HOME|CODEX_HOME|LANG|LC_\w+|TZ|TMPDIR|SSL_CERT_\w+|https?_proxy|no_proxy|all_proxy)$/i.test(x[0])))
  const h = spawn(p.exe, ['app-server'], { cwd: vacia, stdio: ['pipe', 'pipe', 'ignore'], env: pasa })
  try {
    const c = new ClienteCodex(h)
    await c.saluda()
    return await f(c)
  } finally {
    h.kill('SIGKILL')
    rmSync(vacia, { recursive: true, force: true })
  }
}

/** Cuánto cupo le queda a la cuenta. Preguntar no gasta. Este pedido no lleva datos: con `{}` podría rechazarlo. */
export const cupoCodex = (): Promise<unknown> => afuera((c) => c.pide('account/rateLimits/read', null, 20_000))

// ---------- modelos ----------

const FIJOS: { id: string; nombre: string }[] = [{ id: 'gpt-6-luna', nombre: 'GPT-6 Luna' }]
const VALIDO = /^[a-z0-9][a-z0-9.-]{0,60}$/
/** De `model/list`: el que Codex trae elegido va primero. */
export function deLaListaCodex(data: unknown): { id: string; nombre: string }[] {
  return (Array.isArray(data) ? data : [])
    .filter((m) => m && !m.hidden && VALIDO.test(String(m.id)))
    .sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault))
    // «GPT-6-Luna» → «GPT-6 Luna»
    .map((m) => ({ id: String(m.id), nombre: String(m.displayName ?? m.id).replace(/[^\p{L}\p{N} .()-]/gu, '').replace(/^(GPT-[\d.]+)-/i, '$1 ').slice(0, 40).trim() || String(m.id) }))
}
const VIGENCIA = 30 * 60_000
const recuerdo = { ms: null as typeof FIJOS | null, cuando: 0, pidiendo: false }
/** Los que da la cuenta de la persona. Preguntar no gasta cupo. Mientras llega la lista, o si falla, la última o la fija. */
export function modelosCodex(): Modelo[] {
  if (Date.now() - recuerdo.cuando > VIGENCIA && !recuerdo.pidiendo && !process.env.VITEST && guardada(process.env)) {
    recuerdo.pidiendo = true
    void afuera((c) => c.pide('model/list', { limit: 50 }))
      .then((r) => {
        const ms = deLaListaCodex(r?.data)
        if (ms.length) recuerdo.ms = ms
      })
      .catch(() => {})
      .finally(() => Object.assign(recuerdo, { cuando: Date.now(), pidiendo: false }))
  }
  return (recuerdo.ms ?? FIJOS).map((m) => ({ id: m.id, titulo: tr('motor-barrido.modelo.cuenta_chatgpt', { nombre: m.nombre }) }))
}

// ---------- errores ----------

/** Los errores que Codex nombra con una clave, en simple. '' si no es uno de esos: se usa su mensaje. */
export function fallaCodex(e: { message?: unknown; codexErrorInfo?: unknown } | null | undefined): string {
  const i = e?.codexErrorInfo
  const k = typeof i === 'string' ? i : i && typeof i === 'object' ? Object.keys(i)[0]! : ''
  if (/^(usageLimit|apiKeySpendLimit|projectSpendLimit|organizationSpendLimit|gatewaySpendLimit|sessionBudget)Exceeded$/.test(k)) return tr('chat.codex.sin_cupo')
  if (k === 'unauthorized') return tr('chat.codex.sin_sesion')
  if (k === 'modelNotFound') return tr('taller.aviso.falla_modelo')
  if (/^(rateLimitExceeded|serverOverloaded|policyCapacityUnavailable|flexUnavailable|internalServerError)$/.test(k)) return tr('taller.aviso.falla_ocupado')
  if (/^(httpConnectionFailed|responseStream|responseTooMany)/.test(k)) return tr('taller.aviso.falla_red')
  return ''
}
