/**
 * Resumen del benchmark: por tarea y modo, mediana y rango de tokens, costo y turnos de las corridas que pasaron;
 * tasa de éxito; y el ahorro de Puzel frente al agente solo. Escribe <archivo>.summary.json y .md.
 *
 *   pnpm --filter @puzel/bench report results/<archivo>.jsonl [más archivos…]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import type { Mode, RunRecord } from './run'

export const median = (xs: number[]) => {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2
}

export interface Cell {
  runs: number
  passed: number
  tokens: number
  tokensRange: [number, number]
  cost: number
  turns: number
  written: number
  installed: number
}

export interface Row {
  task: string
  kind: string
  base: Cell | null
  puzel: Cell | null
  /** 1 − puzel/base sobre la mediana de tokens (solo si ambos tienen corridas que pasaron) */
  tokenSaving: number | null
  costSaving: number | null
}

function cell(rs: RunRecord[]): Cell | null {
  if (!rs.length) return null
  const ok = rs.filter((r) => r.passed)
  const use = ok.length ? ok : []
  const tk = use.map((r) => r.tokens)
  return {
    runs: rs.length,
    passed: ok.length,
    tokens: median(tk),
    tokensRange: tk.length ? [Math.min(...tk), Math.max(...tk)] : [NaN, NaN],
    cost: median(use.map((r) => r.stats.costUsd ?? NaN)),
    turns: median(use.map((r) => r.stats.turns ?? NaN)),
    written: median(use.map((r) => r.loc.written)),
    installed: median(use.map((r) => r.loc.installed)),
  }
}

export function summarize(records: RunRecord[]): Row[] {
  const tasks = [...new Set(records.map((r) => r.task))]
  return tasks.map((task) => {
    const of = (m: Mode) => records.filter((r) => r.task === task && r.mode === m)
    const base = cell(of('base'))
    const puzel = cell(of('puzel'))
    const valid = base && puzel && base.passed && puzel.passed
    return {
      task,
      kind: records.find((r) => r.task === task)!.kind,
      base,
      puzel,
      tokenSaving: valid ? 1 - puzel.tokens / base.tokens : null,
      costSaving: valid && Number.isFinite(base.cost) && Number.isFinite(puzel.cost) ? 1 - puzel.cost / base.cost : null,
    }
  })
}

const k = (n: number) => (Number.isFinite(n) ? `${Math.round(n / 1000).toLocaleString('es')} k` : '—')
const pct = (n: number | null) => (n == null ? '—' : `${n >= 0 ? '−' : '+'}${Math.abs(Math.round(n * 100))} %`)
const usd = (n: number | undefined) => (n != null && Number.isFinite(n) ? `$${n.toFixed(2)}` : '—')

export function markdown(rows: Row[]): string {
  const lines = [
    '| Tarea | Tipo | Base: tokens (pasaron) | Puzel: tokens (pasaron) | Ahorro tokens | Costo base → Puzel | Líneas escritas base → Puzel (+instaladas) |',
    '|---|---|---|---|---|---|---|',
  ]
  for (const r of rows)
    lines.push(
      `| ${r.task} | ${r.kind} | ${r.base ? `${k(r.base.tokens)} (${r.base.passed}/${r.base.runs})` : '—'} | ${r.puzel ? `${k(r.puzel.tokens)} (${r.puzel.passed}/${r.puzel.runs})` : '—'} | ${pct(r.tokenSaving)} | ${usd(r.base?.cost)} → ${usd(r.puzel?.cost)} | ${r.base?.written ?? '—'} → ${r.puzel?.written ?? '—'} (+${r.puzel?.installed ?? 0}) |`,
    )
  const both = rows.filter((r) => r.tokenSaving != null)
  if (both.length) lines.push('', `Ahorro mediano de tokens en ${both.length} tareas comparables: ${pct(median(both.map((r) => r.tokenSaving!)))}.`)
  lines.push('', 'Solo cuentan las corridas que pasan sus pruebas de aceptación; «—» = sin corridas comparables.')
  return lines.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = process.argv.slice(2)
  if (!files.length) throw new Error('Uso: report <resultados.jsonl> [más…]')
  const records = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as RunRecord))
  const rows = summarize(records)
  const md = markdown(rows)
  const out = files[0]!.replace(/\.jsonl$/, '')
  writeFileSync(`${out}.summary.json`, JSON.stringify(rows, null, 2))
  writeFileSync(`${out}.summary.md`, md + '\n')
  console.log(md)
}
