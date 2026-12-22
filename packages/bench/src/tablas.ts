/**
 * Tablas del informe desde el índice de corridas (corridas.csv): por modelo y modo, por tarea y por herramienta de
 * Puzel. Markdown listo para pegar en ~/comparaciones/README.md.
 *
 *   pnpm --filter @puzel/bench exec tsx src/tablas.ts [~/comparaciones/benchmarks/corridas.csv]
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { salioDeCarpeta } from './metrics'

/** CSV con comillas dobles (los campos con comas o comillas vienen entre comillas). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  const [head, ...body] = rows
  if (!head) return []
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, k) => [h, r[k]!])))
}

const median = (xs: number[]) => {
  if (!xs.length) return NaN
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2
}
const kfmt = (n: number) => (Number.isFinite(n) ? (n >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.round(n)}`) : '—')
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '—')
const short = (m: string) => m.split('/').pop()!
function group<T>(xs: T[], key: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>()
  for (const x of xs) m.set(key(x), [...(m.get(key(x)) ?? []), x])
  return m
}

export function tablas(csvText: string, o: { porEtapa?: boolean; fuera?: (r: Record<string, string>) => boolean } = {}): string {
  // se descartan las corridas de 0 tokens que no pasaron: el modelo no respondió (error del proveedor); y las que
  // salieron de su carpeta (leyeron la copia de Puzel o el benchmark): no son comparables
  const todas = parseCsv(csvText).filter((r) => r.tokens !== '0' || r.paso === 'si')
  const fuera = todas.filter((r) => o.fuera?.(r))
  const R = todas.filter((r) => !fuera.includes(r))
  const out: string[] = [`Corridas válidas: ${R.length} (sin las de 0 tokens: el modelo no respondió${fuera.length ? `; sin ${fuera.length} que salieron de su carpeta: ${fuera.map((r) => `${r.tarea}/${short(r.modelo!)}/${r.modo}/e${r.etapa || '1'}`).join(', ')}` : ''}).`, '']
  const etapaDe = (r: Record<string, string>) => (o.porEtapa ? `e${r.etapa || '1'} ` : '')
  out.push('| Modelo | Modo | Corridas | Pasan | Tokens (mediana) | Tiempo (mediana) | Costo lista (mediana) | Piezas usadas / encajadas |', '|---|---|---|---|---|---|---|---|')
  for (const [key, v] of [...group(R, (r) => `${etapaDe(r)}${short(r.modelo!)}|${r.modo}`)].sort()) {
    const [m, modo] = key.split('|')
    const usadas = v.reduce((n, r) => n + Number(r.piezas_usadas || 0), 0)
    const encajadas = v.reduce((n, r) => n + Number(r.piezas_encajadas || 0), 0)
    out.push(
      `| ${m} | ${modo === 'puzel' ? 'con Puzel' : 'sin Puzel'} | ${v.length} | ${pct(v.filter((r) => r.paso === 'si').length, v.length)} | ${kfmt(median(v.map((r) => Number(r.tokens))))} | ${Math.round(median(v.map((r) => Number(r.segundos))) / 6) / 10} min | $${median(v.map((r) => Number(r.costo_usd || 0))).toFixed(3)} | ${modo === 'puzel' ? `${usadas} / ${encajadas}` : '—'} |`,
    )
  }
  out.push('', '**Por tarea** (pasan / corridas · tokens en mediana):', '', '| Tarea | Modelo | Sin Puzel | Con Puzel |', '|---|---|---|---|')
  for (const [key, v] of [...group(R, (r) => `${r.tarea}|${short(r.modelo!)}`)].sort()) {
    const [t, m] = key.split('|')
    const cell = (modo: string) => {
      const x = v.filter((r) => r.modo === modo)
      return x.length ? `${x.filter((r) => r.paso === 'si').length}/${x.length} · ${kfmt(median(x.map((r) => Number(r.tokens))))}` : '—'
    }
    out.push(`| ${t} | ${m} | ${cell('base')} | ${cell('puzel')} |`)
  }
  const puz = R.filter((r) => r.modo === 'puzel')
  const uso = new Map<string, number>()
  for (const r of puz) for (const t of new Set((r.herramientas_puzel || '').split(' > ').filter(Boolean))) uso.set(t, (uso.get(t) ?? 0) + 1)
  out.push('', `**Uso de Puzel** (de ${puz.length} corridas con Puzel, cuántas llamaron cada herramienta):`, '', '| Herramienta | Corridas |', '|---|---|')
  for (const [t, n] of [...uso].sort((a, b) => b[1] - a[1])) out.push(`| ${t} | ${n} (${pct(n, puz.length)}) |`)
  out.push(`| (ninguna) | ${puz.filter((r) => !r.herramientas_puzel).length} |`)
  return out.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(homedir(), 'comparaciones', 'benchmarks', 'corridas.csv')
  const fuera = (r: Record<string, string>) => {
    const f = join(r.carpeta ?? '', 'resumen.json')
    return existsSync(f) && salioDeCarpeta((JSON.parse(readFileSync(f, 'utf8')) as { stats?: { steps?: { actions: string[] }[] } }).stats?.steps)
  }
  console.log(tablas(readFileSync(file, 'utf8'), { porEtapa: process.argv.includes('--por-etapa'), fuera }))
}
