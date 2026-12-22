/**
 * Resumen de una etapa de la fase 2 (para decidir qué mejorar sin leer los eventos crudos):
 *  - fallas separadas en: proveedor (el modelo no respondió), benchmark sospechoso (servidor de prueba) y agente;
 *  - con vs sin Puzel por tarea y modelo: dónde Puzel ayuda y dónde empeora;
 *  - uso de Puzel: herramientas, desvíos de las instrucciones, piezas encajadas/usadas y por qué el agente no usó
 *    las piezas (frases de su mensaje final);
 *  - tareas por herramienta: si con Puzel se llamó la que corresponde.
 * Escribe ~/comparaciones/benchmarks/etapa-N-analisis.md y lo muestra.
 *
 *   pnpm --filter @puzel/bench exec tsx src/analizar-etapa.ts --etapa 1
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { salioDeCarpeta } from './metrics'
import { parseCsv } from './tablas'

const argv = process.argv.slice(2)
const etapa = argv[argv.indexOf('--etapa') + 1] ?? '1'
const dir = join(homedir(), 'comparaciones', 'benchmarks')
const enEtapa = parseCsv(readFileSync(join(dir, 'corridas.csv'), 'utf8')).filter((r) => (r.etapa || '1') === etapa)
const short = (m: string) => m.split('/').pop()!
type Res = { stats: { final: string; steps?: { actions: string[] }[] }; checks: { name: string; ok: boolean; detail?: string }[] }
const resumen = (r: Record<string, string>): Res | null => {
  const f = join(r.carpeta ?? '', 'resumen.json')
  return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as Res) : null
}

// las que salieron de su carpeta (leyeron la copia de Puzel o el benchmark) no son comparables: se listan y se excluyen
const fuera = enEtapa.filter((r) => salioDeCarpeta(resumen(r)?.stats.steps))
const all = enEtapa.filter((r) => !fuera.includes(r))
const out: string[] = [`# Etapa ${etapa}: análisis (${all.length} corridas)`, '']
if (fuera.length) out.push(`Excluidas por salir de su carpeta (${fuera.length}): ${fuera.map((r) => `${r.tarea}/${short(r.modelo!)}/${r.modo}`).join(', ')}.`, '')

// 1. fallas por origen
// del proveedor: no respondió (0 tokens, error del servidor) o quedó colgado (casi sin turnos ni tokens, nada escrito)
const colgado = (r: Record<string, string>) => Number(r.tokens) < 60_000 && Number(r.turnos || 0) <= 2 && Number(r.lineas_escritas || 0) === 0
const prov = all.filter((r) => r.paso !== 'si' && (r.tokens === '0' || colgado(r) || (resumen(r)?.stats.final ?? '').startsWith('error:')))
const fails = all.filter((r) => r.paso !== 'si' && !prov.includes(r))
const bench = fails.filter((r) => (resumen(r)?.checks ?? []).some((c) => !c.ok && /vite preview no respondió|net::ERR|Timeout \d+ms exceeded/.test(c.detail ?? '')))
const agente = fails.filter((r) => !bench.includes(r))
out.push('## Fallas', '', `- Proveedor (el modelo no respondió): ${prov.length}`, `- Benchmark sospechoso (servidor o clic de la prueba): ${bench.length}`, `- Del agente: ${agente.length}`, '')
if (bench.length || agente.length) {
  out.push('| Tarea | Modelo | Modo | Prueba que falló | Detalle |', '|---|---|---|---|---|')
  for (const r of [...bench, ...agente]) {
    for (const c of (resumen(r)?.checks ?? []).filter((x) => !x.ok))
      out.push(`| ${r.tarea} | ${short(r.modelo!)} | ${r.modo} | ${c.name}${bench.includes(r) ? ' (¿benchmark?)' : ''} | ${(c.detail ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').slice(0, 110)} |`)
  }
  out.push('')
}

// 2. con vs sin Puzel por tarea y modelo
out.push('## Con vs sin Puzel', '', '| Tarea | Modelo | Sin Puzel | Con Puzel | Veredicto |', '|---|---|---|---|---|')
const tokens = (r?: Record<string, string>) => (r ? Number(r.tokens) : NaN)
const keyset = [...new Set(all.map((r) => `${r.tarea}|${r.modelo}`))].sort()
let peor = 0
let mejor = 0
for (const k of keyset) {
  const [t, m] = k.split('|')
  const b = all.find((r) => r.tarea === t && r.modelo === m && r.modo === 'base')
  const p = all.find((r) => r.tarea === t && r.modelo === m && r.modo === 'puzel')
  if (!b || !p) continue
  const cell = (r: Record<string, string>) => `${r.paso === 'si' ? '✔' : '✖'} ${Math.round(tokens(r) / 1000)}k · ${Math.round(Number(r.segundos) / 60)} min`
  let v = '='
  if (b.paso === 'si' && p.paso !== 'si') v = 'Puzel empeora (falla)'
  else if (b.paso !== 'si' && p.paso === 'si') v = 'Puzel ayuda (pasa)'
  else if (tokens(p) > tokens(b) * 1.3) v = 'Puzel gasta más'
  else if (tokens(p) < tokens(b) * 0.77) v = 'Puzel ahorra'
  if (/empeora|más/.test(v)) peor++
  if (/ayuda|ahorra/.test(v)) mejor++
  out.push(`| ${t} | ${short(m!)} | ${cell(b)} | ${cell(p)} | ${v} |`)
}
out.push('', `Puzel ayuda o ahorra en ${mejor}; empeora o gasta más en ${peor}.`, '')

// 3. uso de Puzel
const puz = all.filter((r) => r.modo === 'puzel' && r.tokens !== '0')
const seq = (r: Record<string, string>) => (r.herramientas_puzel || '').split(' > ').filter(Boolean)
const count = (xs: string[], t: string) => xs.filter((x) => x === t).length
const desvios = new Map<string, string[]>()
const flag = (what: string, r: Record<string, string>) => desvios.set(what, [...(desvios.get(what) ?? []), `${r.tarea}/${short(r.modelo!)}`])
for (const r of puz) {
  const s = seq(r)
  if (!s.length) flag('no llamó ninguna herramienta', r)
  if (count(s, 'plan') > 1) flag('más de un plan', r)
  if (count(s, 'add') > 1) flag('más de un add', r)
  if (count(s, 'show') > 2) flag('show repetido (3+)', r)
  if (s.includes('plan') && s.indexOf('find') > s.indexOf('plan')) flag('find después de plan', r)
  if (s.includes('plan') && !s.includes('add') && r.tipo !== 'herramienta') flag('plan sin add (no encajó piezas)', r)
}
const enc = puz.reduce((n, r) => n + Number(r.piezas_encajadas || 0), 0)
const usa = puz.reduce((n, r) => n + Number(r.piezas_usadas || 0), 0)
out.push('## Uso de Puzel', '', `Piezas encajadas ${enc}, usadas en el código ${usa}.`, '', '| Desvío de las instrucciones | Corridas | Dónde |', '|---|---|---|')
for (const [d, xs] of [...desvios].sort((a, b) => b[1].length - a[1].length)) out.push(`| ${d} | ${xs.length} | ${xs.slice(0, 6).join(', ')}${xs.length > 6 ? '…' : ''} |`)
const frases: string[] = []
for (const r of puz) {
  const f = resumen(r)?.stats.final ?? ''
  for (const s of f.split(/(?<=[.!?\n])\s+/)) if (/pieza|puzel|biblioteca/i.test(s) && /\bno\b|prefer|escrib|a mano|pesad|fij|ingl/i.test(s)) frases.push(`- ${r.tarea}/${short(r.modelo!)}: ${s.trim().slice(0, 220)}`)
}
if (frases.length) out.push('', '**Por qué no usó piezas** (de su mensaje final):', '', ...frases.slice(0, 25))
out.push('')

// 4. tareas por herramienta: ¿se llamó la que corresponde?
const ESPERADA: Record<string, string[]> = { color: ['find', 'plan'], tour: ['find', 'plan'], stepper: ['find', 'plan'], enlaces: ['base'], huecos: ['analizar'], faltantes: ['mapa'], publicar: ['infra'] }
out.push('## Tareas por herramienta', '', '| Tarea | Herramienta esperada | Modelo | La llamó | Pasó |', '|---|---|---|---|---|')
for (const r of puz.filter((x) => ESPERADA[x.tarea!])) {
  const s = seq(r)
  out.push(`| ${r.tarea} | ${ESPERADA[r.tarea!]!.join(' o ')} | ${short(r.modelo!)} | ${ESPERADA[r.tarea!]!.some((t) => s.includes(t)) ? 'sí' : `no (${s.join(' > ') || 'ninguna'})`} | ${r.paso === 'si' ? '✔' : '✖'} |`)
}
const text = out.join('\n')
writeFileSync(join(dir, `etapa-${etapa}-analisis.md`), text + '\n')
console.log(text)
