/**
 * Vuelve a correr las pruebas de aceptación sobre el código ya guardado de corridas que fallaron (`codigo/` del
 * registro), sin llamar al modelo: para cuando la falla era del benchmark (una prueba mal escrita, un puerto ocupado)
 * y no del agente. Actualiza resumen.json y la fila de corridas.csv. Instala dependencias en /dev/shm.
 *
 *   pnpm --filter @tgh/bench exec tsx src/reevaluar.ts [--tarea admin] [--prueba tabla] [--dry-run]
 */
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { acceptance, finalChecks, type CheckResult } from './accept'
import { parseCsv } from './tablas'
import { TASKS } from './tasks'

const argv = process.argv.slice(2)
const one = (k: string) => {
  const i = argv.indexOf(`--${k}`)
  return i >= 0 ? argv[i + 1] : undefined
}
const dry = argv.includes('--dry-run')
const saveDir = one('save-dir') ?? join(homedir(), 'comparaciones', 'benchmarks')
const csvFile = join(saveDir, 'corridas.csv')
const text = readFileSync(csvFile, 'utf8')
const head = text.split('\n')[0]!.split(',')
const rows = parseCsv(text)
const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)

let port = 50000
let changed = 0
for (const r of rows) {
  if (r.paso === 'si' || r.tokens === '0') continue
  if (one('tarea') && r.tarea !== one('tarea')) continue
  if (one('prueba') && !(r.fallas ?? '').split(' | ').includes(one('prueba')!)) continue
  const task = TASKS.find((t) => t.id === r.tarea)
  const code = join(r.carpeta ?? '', 'codigo')
  const resumenFile = join(r.carpeta ?? '', 'resumen.json')
  if (!task || !existsSync(code) || !existsSync(resumenFile)) continue
  const resumen = JSON.parse(readFileSync(resumenFile, 'utf8')) as { checks: CheckResult[]; passed: boolean; stats: { final: string; isError: boolean } }
  const tmp = mkdtempSync('/dev/shm/bench-tmp/reevaluar-')
  try {
    cpSync(code, tmp, { recursive: true })
    const checks = [...(await acceptance(tmp, task.checks, port++, join(r.carpeta!, 'capturas'))), ...finalChecks(task.checks, resumen.stats.final)]
    const passed = !resumen.stats.isError && checks.every((c) => c.ok)
    const before = (r.fallas ?? '') || '—'
    const after = checks.filter((c) => !c.ok).map((c) => c.name).join(' | ') || '—'
    console.log(`${passed ? '✔' : '✖'} ${r.tarea} · ${r.modelo} · ${r.modo} · e${r.etapa ?? '?'}: antes falló ${before} → ahora ${after}`)
    if (!dry && (passed || after !== before)) {
      writeFileSync(resumenFile, JSON.stringify({ ...resumen, checks, passed, reevaluado: new Date().toISOString() }, null, 2))
      r.paso = passed ? 'si' : 'no'
      r.fallas = checks.filter((c) => !c.ok).map((c) => c.name).join(' | ')
      changed++
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
if (!dry && changed) writeFileSync(csvFile, [head.join(','), ...rows.map((r) => head.map((h) => cell(r[h] ?? '')).join(','))].join('\n') + '\n')
console.log(`${changed} corridas actualizadas${dry ? ' (sin escribir: --dry-run)' : ''}`)
