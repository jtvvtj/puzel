import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countLoc, parseClaudeStream, totalTokens } from '../src/metrics'
import { markdown, median, summarize } from '../src/report'
import { claudeArgs, type RunRecord } from '../src/run'
import { TASKS } from '../src/tasks'

describe('tareas', () => {
  it('ids únicos, todos los tipos y cada tarea con al menos una prueba que no sea solo compilar', () => {
    expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length)
    expect(new Set(TASKS.map((t) => t.kind))).toEqual(new Set(['nueva-app', 'funcionalidad', 'micro', 'control']))
    for (const t of TASKS) expect(t.checks.some((c) => c.kind !== 'build')).toBe(true)
  })
  it('los pedidos no mencionan tgh ni Puzel (el agente base no debe saber de ellos)', () => {
    for (const t of TASKS) expect(t.prompt).not.toMatch(/tgh|puzel/i)
  })
})

describe('métricas', () => {
  it('lee el stream de Claude Code: herramientas y uso final', () => {
    const out = [
      JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Write' }, { type: 'tool_use', name: 'mcp__puzel__puzel_add' }] } }),
      'basura',
      JSON.stringify({ type: 'result', subtype: 'success', is_error: false, num_turns: 7, duration_ms: 1000, total_cost_usd: 0.42, usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 30, cache_read_input_tokens: 40 }, result: 'listo' }),
    ].join('\n')
    const s = parseClaudeStream(out)
    expect(s.toolCalls).toEqual({ Write: 1, mcp__puzel__puzel_add: 1 })
    expect(totalTokens(s.usage)).toBe(100)
    expect(s.isError).toBe(false)
    expect(parseClaudeStream('').isError).toBe(true)
  })
  it('separa líneas instaladas por Puzel de las escritas', () => {
    const d = mkdtempSync(join(tmpdir(), 'bench-loc-'))
    mkdirSync(join(d, 'src/components/shadcn/button'), { recursive: true })
    writeFileSync(join(d, 'src/components/shadcn/button/button.tsx'), 'a\nb\nc')
    writeFileSync(join(d, 'src/App.tsx'), 'x\ny')
    writeFileSync(join(d, 'puzel.json'), JSON.stringify({ pieces: ['shadcn/button'] }))
    expect(countLoc(d)).toEqual({ total: 5, installed: 3, written: 2 })
    rmSync(d, { recursive: true, force: true })
  })
})

describe('runner y reporte', () => {
  it('base sin MCP ni instrucciones; puzel con sus herramientas e instrucciones', () => {
    const t = TASKS[0]!
    const base = claudeArgs(t, 'base', 'sonnet', '/tmp/x.json', false)
    const pz = claudeArgs(t, 'puzel', 'sonnet', '/tmp/x.json', false)
    expect(base).toContain('--strict-mcp-config')
    expect(base).not.toContain('--append-system-prompt')
    expect(base.join(' ')).not.toContain('mcp__puzel')
    expect(pz).toContain('--append-system-prompt')
    expect(pz.join(' ')).toContain('mcp__puzel__puzel_add')
  })
  it('ahorro solo con corridas que pasaron', () => {
    const rec = (mode: 'base' | 'puzel', tokens: number, passed = true) => ({ task: 'saas', kind: 'nueva-app', mode, tokens, passed, stats: { costUsd: tokens / 1e6, turns: 10 }, loc: { written: 100, installed: 0 } }) as unknown as RunRecord
    const rows = summarize([rec('base', 1000), rec('base', 3000), rec('puzel', 500), rec('puzel', 99, false)])
    expect(rows[0]!.base!.tokens).toBe(2000)
    expect(rows[0]!.puzel!.tokens).toBe(500)
    expect(rows[0]!.tokenSaving).toBeCloseTo(0.75)
    expect(markdown(rows)).toContain('−75 %')
    expect(median([3, 1, 2])).toBe(2)
  })
})
