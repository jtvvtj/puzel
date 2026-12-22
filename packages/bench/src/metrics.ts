/**
 * Métricas de una corrida (puro, testeable): lee el stream de eventos del agente y cuenta líneas de código.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

export interface Usage {
  input: number
  output: number
  cacheWrite: number
  cacheRead: number
}

/** Un turno del agente: lo que hizo y cuánto le costó. */
export interface Step {
  /** herramientas usadas en el turno, resumidas (comando, archivo, argumentos de Puzel) */
  actions: string[]
  /** tokens del turno: contexto leído de caché, contexto nuevo (entrada + escritura de caché) y salida */
  cacheRead: number
  fresh: number
  output: number
  /** tamaño aproximado (tokens ≈ caracteres / 4) de lo que devolvieron sus herramientas */
  resultTokens: number
}

export interface AgentStats {
  usage: Usage
  /** paso a paso (para ver en qué turno se fueron los tokens) */
  steps?: Step[]
  costUsd: number | null
  turns: number | null
  durationMs: number | null
  toolCalls: Record<string, number>
  isError: boolean
  /** último mensaje del agente (para revisar fallas) */
  final: string
}

/**
 * Tope del mensaje final guardado. Las pruebas `final` lo leen entero: con 1.500 caracteres se perdía el principio de
 * respuestas largas (una tabla de precios «en USD/mes» al comienzo quedaba fuera y la prueba fallaba).
 */
export const FINAL_MAX = 20_000

/** Stream JSON de `claude -p --output-format stream-json --verbose`: un evento por línea. */
const short = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1) + '…' : s).replace(/\s+/g, ' ')

/** Resumen legible de una llamada a herramienta. */
export function describeTool(name: string, input: Record<string, unknown>): string {
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string) : '')
  const file = str('file_path').replace(/^.*?\/(?:puzel|tgh)-bench-[^/]+\//, '')
  if (name === 'Bash') return `Bash: ${short(str('command'))}`
  if (name === 'Write') return `Write ${file} (~${Math.round(str('content').length / 4)} tok)`
  if (name === 'Edit') return `Edit ${file}`
  if (name === 'MultiEdit' || name === 'Read') return `${name} ${file}`
  if (name.startsWith('mcp__puzel__')) {
    const { dir: _dir, ...rest } = input
    return `${name.slice('mcp__puzel__'.length)} ${short(JSON.stringify(rest), 110)}`
  }
  return name
}

export function parseClaudeStream(out: string): AgentStats {
  const toolCalls: Record<string, number> = {}
  let result: Record<string, unknown> | null = null
  const steps: Step[] = []
  const byMsg = new Map<string, Step>()
  const toolStep = new Map<string, Step>()
  for (const line of out.split('\n')) {
    if (!line.trim().startsWith('{')) continue
    let ev: Record<string, unknown>
    try {
      ev = JSON.parse(line) as Record<string, unknown>
    } catch {
      continue
    }
    if (ev.type === 'assistant') {
      const msg = (ev.message ?? {}) as { id?: string; content?: unknown[]; usage?: Record<string, number> }
      const content = (msg.content ?? []) as { type: string; name?: string; id?: string; input?: Record<string, unknown> }[]
      // un mismo mensaje llega partido en varios eventos (un bloque por evento): se agrupa por id
      let step = msg.id ? byMsg.get(msg.id) : undefined
      if (!step) {
        const u = msg.usage ?? {}
        step = { actions: [], cacheRead: u.cache_read_input_tokens ?? 0, fresh: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0), output: u.output_tokens ?? 0, resultTokens: 0 }
        steps.push(step)
        if (msg.id) byMsg.set(msg.id, step)
      } else if (msg.usage?.output_tokens) step.output = Math.max(step.output, msg.usage.output_tokens)
      for (const c of content) {
        if (c.type === 'tool_use' && c.name) {
          toolCalls[c.name] = (toolCalls[c.name] ?? 0) + 1
          step.actions.push(describeTool(c.name, c.input ?? {}))
          if (c.id) toolStep.set(c.id, step)
        } else if (c.type === 'text' && !step.actions.length) step.actions.push('texto')
      }
    }
    if (ev.type === 'user') {
      const content = ((ev.message as { content?: unknown[] })?.content ?? []) as { type: string; tool_use_id?: string; content?: unknown }[]
      for (const c of content) {
        const step = c.type === 'tool_result' && c.tool_use_id ? toolStep.get(c.tool_use_id) : undefined
        if (step) step.resultTokens += Math.round((typeof c.content === 'string' ? c.content : JSON.stringify(c.content ?? '')).length / 4)
      }
    }
    if (ev.type === 'result') result = ev
  }
  const u = (result?.usage ?? {}) as Record<string, number>
  return {
    usage: { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0 },
    costUsd: typeof result?.total_cost_usd === 'number' ? result.total_cost_usd : null,
    turns: typeof result?.num_turns === 'number' ? result.num_turns : null,
    durationMs: typeof result?.duration_ms === 'number' ? result.duration_ms : null,
    toolCalls,
    steps,
    isError: !result || result.is_error === true || result.subtype !== 'success',
    final: typeof result?.result === 'string' ? result.result.slice(-FINAL_MAX) : '',
  }
}

/** Resumen legible de una herramienta de OpenCode (bash, write, edit, read, y las MCP como «puzel_puzel_plan»). */
export function describeOpencodeTool(name: string, input: Record<string, unknown>): string {
  const str = (k: string) => (typeof input[k] === 'string' ? (input[k] as string) : '')
  const file = str('filePath').replace(/^.*?\/(?:puzel|tgh)-bench-[^/]+\//, '')
  if (name === 'bash') return `Bash: ${short(str('command'))}`
  if (name === 'write') return `Write ${file} (~${Math.round(str('content').length / 4)} tok)`
  if (name === 'edit' || name === 'read' || name === 'multiedit') return `${name[0]!.toUpperCase()}${name.slice(1)} ${file}`
  const m = /^puzel_(puzel_\w+)$/.exec(name)
  if (m) {
    const { dir: _dir, ...rest } = input
    return `${m[1]} ${short(JSON.stringify(rest), 110)}`
  }
  return name
}

/**
 * Eventos de `opencode run --format json` (uno por línea): step_start, tool_use (part.tool, part.state.input/output),
 * step_finish (part.tokens {input, output, reasoning, cache {read, write}} y part.cost), text y error.
 * Las herramientas MCP se normalizan a los nombres de Claude Code (mcp__puzel__puzel_plan) para comparar.
 */
export function parseOpencodeJson(out: string): AgentStats {
  const toolCalls: Record<string, number> = {}
  const steps: Step[] = []
  const usage: Usage = { input: 0, output: 0, cacheWrite: 0, cacheRead: 0 }
  let cost = 0
  let hasCost = false
  let first: number | null = null
  let last: number | null = null
  let final = ''
  // textos del turno en curso: el mensaje final son todos los del último turno que escribió texto
  let turnTexts: string[] = []
  let error = ''
  let cur: Step | null = null
  for (const line of out.split('\n')) {
    if (!line.trim().startsWith('{')) continue
    let ev: { type?: string; timestamp?: number; part?: Record<string, unknown>; error?: unknown }
    try {
      ev = JSON.parse(line)
    } catch {
      continue
    }
    if (typeof ev.timestamp === 'number') {
      first ??= ev.timestamp
      last = ev.timestamp
    }
    const part = ev.part ?? {}
    if (ev.type === 'step_start') {
      cur = { actions: [], cacheRead: 0, fresh: 0, output: 0, resultTokens: 0 }
      steps.push(cur)
      turnTexts = []
    }
    if (ev.type === 'tool_use') {
      const tool = String(part.tool ?? '')
      const state = (part.state ?? {}) as { input?: Record<string, unknown>; output?: unknown }
      const name = /^puzel_puzel_/.test(tool) ? `mcp__puzel__${tool.slice('puzel_'.length)}` : tool
      toolCalls[name] = (toolCalls[name] ?? 0) + 1
      cur ??= (steps.push({ actions: [], cacheRead: 0, fresh: 0, output: 0, resultTokens: 0 }), steps[steps.length - 1]!)
      cur.actions.push(describeOpencodeTool(tool, state.input ?? {}))
      cur.resultTokens += Math.round((typeof state.output === 'string' ? state.output : JSON.stringify(state.output ?? '')).length / 4)
    }
    if (ev.type === 'text' && typeof part.text === 'string') {
      turnTexts.push(part.text)
      final = turnTexts.join('\n\n')
      if (cur && !cur.actions.length) cur.actions.push('texto')
    }
    if (ev.type === 'step_finish') {
      const t = (part.tokens ?? {}) as { input?: number; output?: number; reasoning?: number; cache?: { read?: number; write?: number } }
      usage.input += t.input ?? 0
      usage.output += (t.output ?? 0) + (t.reasoning ?? 0)
      usage.cacheRead += t.cache?.read ?? 0
      usage.cacheWrite += t.cache?.write ?? 0
      if (typeof part.cost === 'number') {
        cost += part.cost
        hasCost = true
      }
      if (cur) {
        cur.cacheRead = t.cache?.read ?? 0
        cur.fresh = (t.input ?? 0) + (t.cache?.write ?? 0)
        cur.output = (t.output ?? 0) + (t.reasoning ?? 0)
      }
      cur = null
    }
    if (ev.type === 'error') error = JSON.stringify(ev.error ?? part).slice(0, 500)
  }
  return {
    usage,
    costUsd: hasCost ? cost : null,
    turns: steps.length || null,
    durationMs: first != null && last != null ? last - first : null,
    toolCalls,
    steps,
    isError: !!error || !steps.length,
    final: (error ? `error: ${error}\n` : '') + final.slice(-FINAL_MAX),
  }
}

/** Tokens totales que «pasaron» por el modelo (entrada + escritura/lectura de caché + salida). */
export const totalTokens = (u: Usage) => u.input + u.cacheWrite + u.cacheRead + u.output

const CODE = /\.(tsx?|jsx?|css|mjs|cjs)$/
const SKIP = new Set(['node_modules', 'dist', '.git', '.expo', 'build', 'coverage'])

function codeFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const e of readdirSync(dir)) {
    if (SKIP.has(e) || e.startsWith('.')) continue
    const p = join(dir, e)
    const st = statSync(p)
    if (st.isDirectory()) codeFiles(p, out)
    else if (CODE.test(e) && st.size < 2_000_000) out.push(p)
  }
  return out
}

/**
 * Líneas de código del proyecto final, separadas en las que copió Puzel (carpetas de las piezas de puzel.json)
 * y el resto (escritas por el agente o que ya venían en el proyecto de inicio, que se descuentan con `baseline`).
 */
export function countLoc(dir: string, baseline = 0): { total: number; installed: number; written: number } {
  let pieces: string[] = []
  try {
    pieces = (JSON.parse(readFileSync(join(dir, 'puzel.json'), 'utf8')) as { pieces: string[] }).pieces
  } catch {}
  const pieceDirs = pieces.map((id) => `components/${id}/`)
  let total = 0
  let installed = 0
  for (const f of codeFiles(dir)) {
    const txt = readFileSync(f, 'utf8')
    const n = txt.split('\n').length
    total += n
    const rel = relative(dir, f).replace(/\\/g, '/')
    // también las dependencias de las piezas (no están en puzel.json): Puzel les pone la cabecera «Origen:»
    const copied = pieceDirs.some((p) => rel.includes(p)) || (rel.endsWith('lib/utils.ts') && pieces.length > 0) || /^\s*(\/\/|\/\*|\*).*Origen:/m.test(txt.split('\n').slice(0, 4).join('\n'))
    if (copied) installed += n
  }
  return { total, installed, written: Math.max(0, total - installed - baseline) }
}

/**
 * ¿El agente salió de la carpeta del proyecto? (leyó la copia del repo, el código de Puzel, la config aislada o las
 * tareas del benchmark). Esas corridas no son comparables: se listan aparte y no entran en las tablas.
 * (tgh-… es el nombre de antes: las corridas viejas guardadas en results/ lo traen; /home/<usuario>/tgh es la carpeta del repo)
 */
export const FUERA_DE_CARPETA = /(?:puzel|tgh)-etapas-|\/home\/[^/\s]+\/tgh(\/|\b)|(?:puzel|tgh)-bench-cfg-|\/packages\/(bench|puzel)\//
export function salioDeCarpeta(steps: Pick<Step, 'actions'>[] | undefined): boolean {
  return (steps ?? []).some((s) => s.actions.some((a) => FUERA_DE_CARPETA.test(a)))
}
