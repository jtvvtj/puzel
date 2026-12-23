/**
 * Cuánto cupo le queda a cada IA. Solo cuenta lo que dice el propio servicio, sin gastar mensajes:
 *   Claude       `claude -p "/usage"`, y los `rate_limit_event` mientras trabaja
 *   OpenCode Go  `GET /inference/go/v1/usage` con la clave de la persona (https://opencode.ai/docs/go/)
 *   Codex        `account/rateLimits/read`
 * Los modelos gratis no lo dicen. Cuando no se sabe se contesta `seguro: false`, nunca un número inventado: Puzel sigue con
 * la misma IA hasta que el servicio la corte. Todo se lee con tolerancia, porque varias de estas formas pueden cambiar.
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { cupoCodex } from '../codex'
import type { AgentName } from '../open'
import { entornoAgente } from '../taller'

export interface Cupo {
  /** cuánto lleva usado, de 0 a 100 */
  usado?: number
  /** cuándo vuelve (ms) */
  vuelve?: number
  /** de cuántos minutos es ese cupo */
  ventana?: number
  /** lo dijo el propio servicio */
  seguro: boolean
}
/** `modelo`: en OpenCode el cupo depende del plan, y en Claude algunos modelos tienen uno aparte. */
export type LeerCupo = (agente: AgentName, modelo?: string) => Promise<Cupo>

const NO_SE: Cupo = { seguro: false }
const HORAS_5 = 300
const SEMANA = 10_080
const MES = 43_200
const num = (x: unknown): number | undefined => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : undefined)
const fecha = (x: unknown) => (typeof x === 'string' ? num(Date.parse(x)) : undefined)

interface Ventana { usado?: number; vuelve?: number; ventana?: number }
/** Manda la agotada que vuelve más tarde; si ninguna lo está, la más usada. */
function laQueManda(todas: Ventana[]): Cupo {
  const vs = todas.filter((v): v is Ventana & { usado: number } => v.usado !== undefined)
  if (!vs.length) return NO_SE
  const llenas = vs.filter((v) => v.usado >= 100)
  const m = llenas.length ? llenas.reduce((x, v) => ((v.vuelve ?? Infinity) > (x.vuelve ?? Infinity) ? v : x)) : vs.reduce((x, v) => (v.usado > x.usado ? v : x))
  // sin uso todavía no partió la cuenta: la hora que dan no significa nada
  return { usado: m.usado, ...(m.vuelve && m.usado > 0 ? { vuelve: m.vuelve } : {}), ...(m.ventana ? { ventana: m.ventana } : {}), seguro: true }
}

/** `account/rateLimits/read`. Cada cuenta tiene sus ventanas: la gratis, una sola de 30 días. */
export function delCodex(r: any): Cupo {
  const x = r?.rateLimits
  const c = laQueManda([x?.primary, x?.secondary].map((v) => ({ usado: num(v?.usedPercent), vuelve: num(v?.resetsAt) && v.resetsAt * 1000, ventana: num(v?.windowDurationMins) })))
  // el servicio dice que no se puede usar, aunque el porcentaje no llegue
  return r?.ordinaryUsageAllowed === false || x?.ordinaryUsageAllowed === false ? { ...c, usado: 100, seguro: true } : c
}
/** La respuesta de `/usage`: los renglones de `--output-format stream-json`. */
export function delUsoClaude(salida: string, modelo = ''): Cupo {
  for (const l of salida.split('\n')) {
    try {
      const ev = JSON.parse(l)
      const ls = (ev?.usage_report ?? ev?.message?.usage_report ?? ev?.result?.usage_report)?.rate_limits?.limits
      if (!Array.isArray(ls)) continue
      // el semanal de un modelo cuenta solo para ese modelo
      const mias = ls.filter((x) => x && (x.kind !== 'weekly_scoped' || (!!modelo && JSON.stringify(x).toLowerCase().includes(modelo.toLowerCase()))))
      return laQueManda(mias.map((x) => ({ usado: num(x.percent), vuelve: fecha(x.resets_at), ventana: x.kind === 'session' ? HORAS_5 : SEMANA })))
    } catch {}
  }
  return NO_SE
}
/** Lo que Claude avisa mientras trabaja. `cobra`: ya está usando algo que se paga aparte del plan. null: no es ese aviso. */
export function delAvisoClaude(linea: string): { cupo: Cupo; cobra: boolean } | null {
  if (!linea.includes('rate_limit_event')) return null
  try {
    const ev = JSON.parse(linea)
    if (ev?.type !== 'rate_limit_event') return null
    const x = ev.rate_limit_info ?? ev
    // aquí el uso va de 0 a 1
    const de = (v: any, ventana?: number): Ventana => ({ usado: v?.status === 'rejected' ? 100 : num(v?.utilization) !== undefined ? Math.round(v.utilization * 1000) / 10 : undefined, vuelve: num(v?.resetsAt) && v.resetsAt * 1000, ventana })
    const w = x.unifiedWindows
    const c = laQueManda([...(w ? [de(w.five_hour, HORAS_5), de(w.seven_day, SEMANA)] : []), de(x, x.rateLimitType === 'five_hour' ? HORAS_5 : x.rateLimitType === 'seven_day' ? SEMANA : undefined)])
    return { cupo: c, cobra: x.isUsingOverage === true }
  } catch {
    return null
  }
}
export function deGo(j: any): Cupo {
  const u = j?.usage ?? j
  return laQueManda(([['rolling', HORAS_5], ['weekly', SEMANA], ['monthly', MES]] as const).map(([k, ventana]) => ({ usado: num(u?.[k]?.percent), vuelve: fecha(u?.[k]?.resetsAt), ventana })))
}

/** Con el Claude de la persona, fuera del encierro (ahí no entra la sesión completa), en una carpeta vacía y sin herramientas. */
function usoClaude(): Promise<string> {
  return new Promise((ok) => {
    const vacia = mkdtempSync(join(tmpdir(), 'puzel-cupo-'))
    const h = spawn('claude', ['-p', '/usage', '--output-format', 'stream-json', '--verbose', '--tools', '', '--strict-mcp-config', '--setting-sources', 'user'], { cwd: vacia, stdio: ['ignore', 'pipe', 'ignore'], env: entornoAgente() })
    let salida = ''
    const reloj = setTimeout(() => h.kill('SIGKILL'), 30_000)
    const fin = () => {
      clearTimeout(reloj)
      rmSync(vacia, { recursive: true, force: true })
      ok(salida)
    }
    h.stdout.on('data', (x) => (salida = (salida + String(x)).slice(-500_000)))
    h.once('error', fin)
    h.once('close', fin)
  })
}
export const GO = 'https://opencode.ai/inference/go/v1/usage'
/** La clave va solo en la cabecera, a esa dirección y sin seguir desvíos. Nada de lo que falle aquí sale con ella: se calla. */
async function usoGo(env: NodeJS.ProcessEnv = process.env): Promise<unknown> {
  const f = join(env.XDG_DATA_HOME ?? join(env.HOME ?? homedir(), '.local', 'share'), 'opencode', 'auth.json')
  const clave = (JSON.parse(readFileSync(f, 'utf8')) as Record<string, { key?: unknown } | undefined>)['opencode-go']?.key
  if (typeof clave !== 'string' || !clave) return null
  const r = await fetch(GO, { headers: { authorization: `Bearer ${clave}`, 'user-agent': 'puzel' }, redirect: 'error', signal: AbortSignal.timeout(15_000) })
  return r.ok ? await r.json() : null
}

export const leerCupo: LeerCupo = async (agente, modelo = '') => {
  try {
    if (agente === 'codex') return delCodex(await cupoCodex())
    if (agente === 'claude') return delUsoClaude(await usoClaude(), modelo)
    return modelo.startsWith('opencode-go/') ? deGo(await usoGo()) : NO_SE
  } catch {
    // sin sesión, sin internet o con otra forma: no se sabe
    return NO_SE
  }
}
