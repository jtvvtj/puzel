/**
 * `puzel open [claude|opencode|codex]`: Puzel no trae modelo propio. Detecta los agentes que el usuario ya tiene
 * instalados, prepara el proyecto para que vean el servidor MCP y las instrucciones de Puzel, y abre el elegido.
 *
 * - Nunca pisa la configuración del usuario: en `.mcp.json` y `opencode.json` solo agrega la entrada «puzel»; los
 *   archivos de agente propios de Puzel se escriben si faltan; en `AGENTS.md` (Codex) se agrega una sección marcada.
 * - Codex recibe el servidor MCP por `-c` en la línea de comandos: no se toca `~/.codex/config.toml`.
 */
import { spawn } from 'node:child_process'
import { accessSync, constants, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { delimiter, dirname, join } from 'node:path'
import { AGENT_INSTRUCTIONS, agentFiles } from './agent'
import { safeTarget } from './add'

export const AGENTS = ['claude', 'opencode', 'codex'] as const
export type AgentName = (typeof AGENTS)[number]

export const AGENT_LABEL: Record<AgentName, string> = { claude: 'Claude Code', opencode: 'OpenCode', codex: 'Codex' }

/**
 * Combinación recomendada por agente para el paso «encajar»: modelo barato primero y fuerte si no alcanza.
 * `undefined` = el modelo por defecto que el usuario tenga configurado en ese agente. Provisional: el benchmark
 * (modo «puzel+fit») decide la recomendación final. En OpenCode el barato es uno gratuito de su catálogo.
 */
export const RECOMMENDED_MODELS: Record<AgentName, { cheap?: string; strong?: string }> = {
  claude: { cheap: 'haiku', strong: 'sonnet' },
  opencode: { cheap: 'opencode/deepseek-v4.1-flash-free' },
  codex: {},
}

export interface PuzelConfig {
  agent?: AgentName
  models?: { cheap?: string; strong?: string }
}

const CODEX_START = '<!-- puzel:start -->'
const CODEX_END = '<!-- puzel:end -->'

/** Agentes instalados (en el PATH). */
export function detectAgents(which: (bin: string) => boolean = onPath): AgentName[] {
  return AGENTS.filter((a) => which(a))
}

let visto: { path: string; cuando: number; hay: Map<string, boolean> } | null = null
/**
 * ¿Está instalado? Mira las carpetas directo: lanzar «which» detiene a Puzel, y en WSL recorría además las de Windows, que son
 * lentas y cuyos programas no sirven aquí. Se recuerda unos segundos.
 */
export function onPath(bin: string): boolean {
  const path = process.env.PATH ?? ''
  if (!visto || visto.path !== path || Date.now() - visto.cuando > 5000) visto = { path, cuando: Date.now(), hay: new Map() }
  let r = visto.hay.get(bin)
  if (r === undefined) {
    const nombres = process.platform === 'win32' ? [`${bin}.exe`, `${bin}.cmd`] : [bin]
    r = path.split(delimiter).some((d) => d && !(process.platform === 'linux' && /^\/mnt\/[a-z]\//.test(d)) && nombres.some((n) => {
      try {
        accessSync(join(d, n), constants.X_OK)
        return statSync(join(d, n)).isFile()
      } catch {
        return false
      }
    }))
    visto.hay.set(bin, r)
  }
  return r
}

export function readConfig(dir: string): PuzelConfig & Record<string, unknown> {
  const p = join(dir, 'puzel.json')
  if (!existsSync(p)) return {}
  try {
    return JSON.parse(readFileSync(p, 'utf8')) as PuzelConfig & Record<string, unknown>
  } catch {
    return {}
  }
}

/** Guarda la elección del usuario en puzel.json sin tocar el resto (piezas instaladas, fechas…). */
export function writeConfig(dir: string, patch: PuzelConfig) {
  const cur = readConfig(dir)
  writeFileSync(safeTarget(dir, 'puzel.json'), JSON.stringify({ ...cur, ...patch, models: { ...(cur.models ?? {}), ...(patch.models ?? {}) } }, null, 2) + '\n')
}

/** Combina un JSON existente con la entrada de Puzel (sin perder lo demás). */
export function mergeJson(path: string, add: (cur: Record<string, unknown>) => Record<string, unknown>): string {
  let cur: Record<string, unknown> = {}
  if (existsSync(path)) {
    try {
      cur = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    } catch {
      throw new Error(`${path} no es JSON válido: corrígelo o bórralo y vuelve a intentar.`)
    }
  }
  return JSON.stringify(add(cur), null, 2) + '\n'
}

/**
 * Deja el proyecto listo para el agente elegido. Devuelve los archivos que creó o cambió.
 * `mcpCommand` = cómo lanzar el servidor MCP de Puzel (p. ej. ['node', '/ruta/bin/puzel.mjs', 'mcp']).
 */
export function prepareProject(dir: string, agent: AgentName, mcpCommand: string[]): string[] {
  const files = agentFiles(mcpCommand)
  const [cmd, ...args] = mcpCommand
  const touched: string[] = []
  const write = (rel: string, content: string) => {
    const abs = safeTarget(dir, rel)
    if (existsSync(abs) && readFileSync(abs, 'utf8') === content) return
    mkdirSync(dirname(abs), { recursive: true })
    writeFileSync(abs, content)
    touched.push(rel)
  }
  const writeIfMissing = (rel: string) => {
    if (!existsSync(join(dir, rel))) write(rel, files[rel]!)
  }
  if (agent === 'claude') {
    write('.mcp.json', mergeJson(join(dir, '.mcp.json'), (c) => ({ ...c, mcpServers: { ...((c.mcpServers as object) ?? {}), puzel: { command: cmd, args } } })))
    writeIfMissing('.claude/agents/puzel.md')
  } else if (agent === 'opencode') {
    write(
      'opencode.json',
      mergeJson(join(dir, 'opencode.json'), (c) => ({ $schema: 'https://opencode.ai/config.json', ...c, mcp: { ...((c.mcp as object) ?? {}), puzel: { type: 'local', command: mcpCommand, enabled: true, timeout: 600_000 } } })),
    )
    writeIfMissing('.opencode/agent/puzel.md')
  } else {
    const p = join(dir, 'AGENTS.md')
    const cur = existsSync(p) ? readFileSync(p, 'utf8') : ''
    const section = `${CODEX_START}\n## Puzel\n\nEste proyecto usa Puzel (servidor MCP «puzel») para armar la interfaz con piezas de la biblioteca de Puzel.\n\n${AGENT_INSTRUCTIONS}\n${CODEX_END}`
    const next = cur.includes(CODEX_START) ? cur.replace(new RegExp(`${CODEX_START}[\\s\\S]*?${CODEX_END}`), section) : `${cur ? cur.trimEnd() + '\n\n' : ''}${section}\n`
    write('AGENTS.md', next)
  }
  return touched
}

/** Argumentos para abrir el agente en modo interactivo, ya con Puzel. */
export function launchArgs(agent: AgentName, dir: string, mcpCommand: string[], model?: string): string[] {
  if (agent === 'claude') return ['--agent', 'puzel', ...(model ? ['--model', model] : [])]
  if (agent === 'opencode') return [dir, '--agent', 'puzel', ...(model ? ['-m', model] : [])]
  const [cmd, ...args] = mcpCommand
  return ['-c', `mcp_servers.puzel.command=${JSON.stringify(cmd)}`, '-c', `mcp_servers.puzel.args=${JSON.stringify(args)}`, ...(model ? ['-m', model] : [])]
}

/** Abre el agente heredando la terminal. Resuelve con su código de salida. */
export function launch(agent: AgentName, dir: string, mcpCommand: string[], model?: string): Promise<number> {
  return new Promise((res, rej) => {
    const child = spawn(agent, launchArgs(agent, dir, mcpCommand, model), { cwd: dir, env: { ...process.env, PWD: dir }, stdio: 'inherit' })
    child.on('error', rej)
    child.on('exit', (code) => res(code ?? 0))
  })
}
