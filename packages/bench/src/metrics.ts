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

export interface AgentStats {
  usage: Usage
  costUsd: number | null
  turns: number | null
  durationMs: number | null
  toolCalls: Record<string, number>
  isError: boolean
  /** último mensaje del agente (para revisar fallas) */
  final: string
}

/** Stream JSON de `claude -p --output-format stream-json --verbose`: un evento por línea. */
export function parseClaudeStream(out: string): AgentStats {
  const toolCalls: Record<string, number> = {}
  let result: Record<string, unknown> | null = null
  for (const line of out.split('\n')) {
    if (!line.trim().startsWith('{')) continue
    let ev: Record<string, unknown>
    try {
      ev = JSON.parse(line) as Record<string, unknown>
    } catch {
      continue
    }
    if (ev.type === 'assistant') {
      const content = ((ev.message as { content?: unknown[] })?.content ?? []) as { type: string; name?: string }[]
      for (const c of content) if (c.type === 'tool_use' && c.name) toolCalls[c.name] = (toolCalls[c.name] ?? 0) + 1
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
    isError: !result || result.is_error === true || result.subtype !== 'success',
    final: typeof result?.result === 'string' ? result.result.slice(-1500) : '',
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
    const n = readFileSync(f, 'utf8').split('\n').length
    total += n
    const rel = relative(dir, f).replace(/\\/g, '/')
    if (pieceDirs.some((p) => rel.includes(p)) || rel.endsWith('lib/utils.ts') && pieces.length) installed += n
  }
  return { total, installed, written: Math.max(0, total - installed - baseline) }
}
