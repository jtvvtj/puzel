/**
 * Comprobaciones sobre un proyecto completo (con páginas compiladas), creado por Puzel de verdad:
 *   tsx test/apps/completa.ts <proyecto creado con puzel plan --add> [regla…] [--fallas] [--tipo tienda]
 * El proyecto debe estar en el mismo disco que su copia (/dev/shm): se copia con enlaces duros, sin reinstalar nada.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { correrSonda } from '../../src/comprobar/arnes'
import { SONDAS } from '../../src/comprobar/indice'
import { FALLAS_GENERALES } from './fallas-generales'
import { FALLAS_OWASP } from './fallas-owasp'
import { FALLAS_PAGINAS } from './fallas-paginas'
import type { Cambio } from './fallas-tienda'

/** Copia el proyecto, le pone la falla y lo compila si tocó las páginas. */
export function copiaCon(proyecto: string, cambios: Cambio[]): string {
  const dir = mkdtempSync(join(dirname(proyecto), 'puzel-falla-'))
  execFileSync('cp', ['-al', `${proyecto}/.`, dir])
  let compilar = false
  for (const [archivo, de, a] of cambios) {
    const f = join(dir, archivo)
    const antes = existsSync(f) ? readFileSync(f, 'utf8') : ''
    const despues = typeof de === 'string' ? antes.split(de).join(a) : antes.replace(de, a)
    if (antes === despues && String(de) !== a && !despues.includes(a)) throw new Error(`la falla no calza en ${archivo}: ${String(de).slice(0, 80)}`)
    // archivo nuevo (el enlace duro apunta al original: no se escribe encima)
    writeFileSync(`${f}.nuevo`, despues)
    renameSync(`${f}.nuevo`, f)
    if (/^src\/|index\.html/.test(archivo)) compilar = true
  }
  if (compilar) {
    const r = spawnSync('npx', ['vite', 'build', '--outDir', 'dist-nuevo'], { cwd: dir, encoding: 'utf8' })
    if (r.status !== 0) throw new Error(`no compila: ${(r.stderr || r.stdout).slice(-300)}`)
    renameSync(join(dir, 'dist'), join(dir, '.dist-antes'))
    renameSync(join(dir, 'dist-nuevo'), join(dir, 'dist'))
  }
  return dir
}
/** Pone la app de referencia dentro de un proyecto creado por Puzel. */
export function poner(proyecto: string, tipo: string) {
  const aqui = import.meta.dirname
  cpSync(join(aqui, `${tipo}.ts`), join(proyecto, 'servidor', 'rutas.ts'))
  if (existsSync(join(aqui, `${tipo}.page.tsx`))) cpSync(join(aqui, `${tipo}.page.tsx`), join(proyecto, 'src', 'page.tsx'))
  const r = spawnSync('npm', ['run', 'build'], { cwd: proyecto, encoding: 'utf8' })
  if (r.status !== 0) throw new Error((r.stdout + r.stderr).slice(-1500))
}

if (process.argv[1]?.endsWith('completa.ts')) {
  const args = process.argv.slice(2)
  const i = args.indexOf('--tipo')
  const tipo = i >= 0 ? args.splice(i, 2)[1]! : 'tienda'
  const fallas = args.includes('--fallas')
  const [proyecto, ...solo] = args.filter((a) => a !== '--fallas')
  const sondas = SONDAS[tipo]!
  // con otro tipo de app: solo las fallas de sus propias páginas
  const FALLAS = tipo === 'tienda' ? { ...FALLAS_GENERALES, ...FALLAS_OWASP } : (FALLAS_PAGINAS[tipo] ?? {})
  const lista = Object.keys(fallas ? FALLAS : sondas).map(Number).filter((n) => !solo.length || solo.includes(String(n)))
  if (!fallas) poner(proyecto!, tipo)
  let mal = 0
  const obrero = async () => {
    for (let n = lista.shift(); n; n = lista.shift()) {
      let linea: string
      try {
        const r = await correrSonda(n, sondas[n]!, fallas ? copiaCon(proyecto!, FALLAS[n]!) : proyecto!)
        const ok = r.estado === (fallas ? 'falta' : 'cumple')
        if (!ok) mal++
        linea = `${ok ? '✔' : '✖'} ${n} ${r.estado} ${r.ms} ms ${r.detalle.replace(/\n/g, ' ').slice(0, 170)}`
      } catch (e) {
        mal++
        linea = `✖ ${n} ${(e as Error).message.slice(0, 250)}`
      }
      console.log(linea)
    }
  }
  await Promise.all([1, 2, 3, 4, 5].map(obrero))
  console.log(mal ? `${mal} mal` : 'todo bien')
}
