/**
 * Vuelve a contar las piezas encajadas y usadas desde el código guardado de cada corrida (`codigo/` del registro), sin
 * llamar al modelo: `piecesUsed` miraba solo src/ y en Expo (app/, raíz) daba siempre 0 usadas. Actualiza `piezas` en
 * resumen.json y las columnas piezas_encajadas / piezas_usadas de corridas.csv.
 *
 *   pnpm --filter @puzel/bench exec tsx src/recalcular-piezas.ts [--dry-run]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { exigirSinRunner } from './guardia'
import { piecesUsed } from './run'
import { parseCsv } from './tablas'

const argv = process.argv.slice(2)
const dry = argv.includes('--dry-run')
exigirSinRunner(dry)
const i = argv.indexOf('--save-dir')
const saveDir = i >= 0 ? argv[i + 1]! : join(homedir(), 'comparaciones', 'benchmarks')
const csvFile = join(saveDir, 'corridas.csv')
const text = readFileSync(csvFile, 'utf8')
const head = text.split('\n')[0]!.split(',')
const rows = parseCsv(text)
const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

let changed = 0
for (const r of rows) {
  if (r.modo !== 'puzel' || !r.carpeta) continue
  const code = join(r.carpeta, 'codigo')
  const resumenFile = join(r.carpeta, 'resumen.json')
  if (!existsSync(code) || !existsSync(resumenFile)) continue
  const p = piecesUsed(code)
  const enc = String(p.encajadas.length)
  const usa = String(p.usadas.length)
  if (enc === r.piezas_encajadas && usa === r.piezas_usadas) continue
  console.log(`${r.tarea} · ${r.modelo} · e${r.etapa ?? '?'}: usadas/encajadas ${r.piezas_usadas}/${r.piezas_encajadas} → ${usa}/${enc}`)
  changed++
  if (dry) continue
  const resumen = JSON.parse(readFileSync(resumenFile, 'utf8')) as Record<string, unknown>
  writeFileSync(resumenFile, JSON.stringify({ ...resumen, piezas: p, piezasRecalculadas: new Date().toISOString() }, null, 2))
  r.piezas_encajadas = enc
  r.piezas_usadas = usa
}
if (!dry && changed) writeFileSync(csvFile, [head.join(','), ...rows.map((r) => head.map((h) => cell(r[h] ?? '')).join(','))].join('\n') + '\n')
console.log(`${changed} corridas ${dry ? 'cambiarían (--dry-run: no escribí nada)' : 'actualizadas'}`)
