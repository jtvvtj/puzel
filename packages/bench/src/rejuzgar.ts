/**
 * Vuelve a juzgar corridas guardadas de apps completas con el juez actual (el mismo para todas): instala, compila y
 * comprueba el código guardado. No llama a ningún modelo. El primer juicio queda en `juicioOriginal`.
 *   tsx src/rejuzgar.ts ~/comparaciones/prueba-reglas [filtro…]
 */
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { comando, entornoLimpio } from '../../puzel/src/comprobar/arnes'
import { juzgar } from './juez'
import { TAREAS_REGLAS } from './tareas-reglas'

const [raiz, ...filtros] = process.argv.slice(2)
const lista = (readdirSync(raiz!, { recursive: true }) as string[]).filter((f) => f.endsWith('resumen.json') && /^r-/.test(f) && filtros.every((x) => f.includes(x))).sort()
for (const f of lista) {
  const reg = join(raiz!, f, '..')
  const d = JSON.parse(readFileSync(join(raiz!, f), 'utf8'))
  const task = TAREAS_REGLAS.find((t) => t.id === d.task)
  if (!task) continue
  const dir = mkdtempSync(join(tmpdir(), 'puzel-rejuzgar-'))
  try {
    cpSync(join(reg, 'codigo'), dir, { recursive: true })
    // el código lo escribió un modelo: su .npmrc podría ejecutar programas o leer claves. Se quita, y se instala
    // encerrado (con red), sin scripts y con el entorno limpio; compilar va además sin red
    rmSync(join(dir, '.npmrc'), { force: true })
    const [ci, ai] = comando(dir, ['npm', 'install', '--no-audit', '--no-fund', '--loglevel=error', '--ignore-scripts', '--registry=https://registry.npmjs.org/'], { red: true })
    const i = spawnSync(ci, ai, { cwd: dir, encoding: 'utf8', timeout: 600_000, env: entornoLimpio() })
    const [c, a] = comando(dir, ['npm', 'run', 'build', '--silent'], { red: false })
    const b = spawnSync(c, a, { cwd: dir, encoding: 'utf8', timeout: 400_000, env: entornoLimpio() })
    const j = await juzgar(dir, task, join(reg, 'capturas'))
    const nuevo = { ...d, juicioOriginal: d.juicioOriginal ?? d.juicio, juicio: j, compila: b.status === 0 }
    writeFileSync(join(raiz!, f), JSON.stringify(nuevo, null, 2))
    console.log(`${f.replace('/resumen.json', '')}: ${j.cumple}/${j.total} (antes ${nuevo.juicioOriginal?.cumple}/${nuevo.juicioOriginal?.total}) · ocultas ${j.ocultas.filter((o) => o.estado === 'cumple').length}/${j.ocultas.length}${i.status ? ' · falló npm install' : ''}${b.status ? ' · no compila' : ''}`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
