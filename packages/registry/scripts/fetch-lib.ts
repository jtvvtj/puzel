/**
 * Descarga una librería «download» desde la fuente oficial de su autor, en la máquina del usuario.
 *
 *   pnpm registry:fetch <librería> [--only a,b] [--all] [--json]
 *
 * El repo trae solo las fichas (item.json, y la demo cuando es nuestra). Este script corre el importer de la
 * librería sobre las piezas que faltan, conserva lo que la ficha ya define (descripción, categorías, props, vista
 * previa) y toma del autor el código, sus dependencias y su demo. Fija la versión: la primera descarga graba el
 * sha256 de cada respuesta en `items/<lib>/fetch-lock.json` y las siguientes avisan si el autor la cambió.
 * Al final regenera el manifest. Con `--json` emite el progreso como líneas JSON (lo usa el Studio).
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { libraryLicenseSchema, type ItemInput } from '../src/schema'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const lib = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--only')
const json = args.includes('--json')
const all = args.includes('--all')
const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1]?.split(',') : null

type Event = { type: 'start' | 'log' | 'warn' | 'done' | 'error'; message: string; total?: number; fetched?: number; missing?: string[]; ids?: string[] }
const emit = (e: Event) => {
  if (json) console.log(JSON.stringify(e))
  else console[e.type === 'error' || e.type === 'warn' ? 'error' : 'log'](`${e.type === 'error' ? '✖ ' : e.type === 'warn' ? '⚠ ' : e.type === 'done' ? '✔ ' : ''}${e.message}`)
}

/** Campos que trae el autor (código y lo que depende de él); el resto lo define la ficha. */
const FROM_SOURCE = ['files', 'exportName', 'dependencies', 'registryDependencies', 'css', 'tailwindCss'] as const

function run(cmd: string, argv: string[], env: Record<string, string>): Promise<number> {
  return new Promise((res) => {
    const child = spawn(cmd, argv, { cwd: root, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    const relay = (warn: boolean) => (chunk: Buffer) => {
      for (const line of chunk.toString().split('\n').filter((l) => l.trim())) emit({ type: warn || line.startsWith('⚠') ? 'warn' : 'log', message: line.trim() })
    }
    child.stdout.on('data', relay(false))
    child.stderr.on('data', relay(true))
    child.on('exit', (code) => res(code ?? 1))
  })
}

async function main() {
  if (!lib) throw new Error('Uso: pnpm registry:fetch <librería> [--only a,b] [--all]')
  const libDir = join(root, 'items', lib)
  if (!existsSync(join(libDir, 'library.json'))) throw new Error(`No existe la librería «${lib}».`)
  const info = libraryLicenseSchema.parse(JSON.parse(readFileSync(join(libDir, 'library.json'), 'utf8')))
  if (info.distribution !== 'download' || !info.download) throw new Error(`«${lib}» ya viene incluida en puzel: no hace falta descargarla.`)

  // fichas a completar: sin código (o todas con --all), filtradas por --only
  const names = readdirSync(libDir).filter((n) => existsSync(join(libDir, n, 'item.json')))
  const fichas = new Map<string, { item: ItemInput; demo: string | null }>()
  for (const n of names) {
    if (onlyArg && !onlyArg.includes(n)) continue
    const item = JSON.parse(readFileSync(join(libDir, n, 'item.json'), 'utf8')) as ItemInput
    if (!all && existsSync(join(libDir, n, item.files[0]!))) continue
    const demoPath = item.demo ? join(libDir, n, item.demo) : null
    fichas.set(n, { item, demo: demoPath && existsSync(demoPath) ? readFileSync(demoPath, 'utf8') : null })
  }
  if (!fichas.size) return emit({ type: 'done', message: `${info.title}: ya está descargada.`, total: 0, fetched: 0 })
  emit({ type: 'start', message: `${info.title}: descargando ${fichas.size} piezas desde ${new URL(info.download.registry).host} (licencia ${info.license}: úsalas en tu app; no redistribuyas su código).`, total: fichas.size })

  const work = mkdtempSync(join(tmpdir(), 'puzel-fetch-'))
  const changes = join(work, 'changes.json')
  const code = await run(
    process.execPath,
    ['--import', 'tsx', '--import', join(root, 'scripts', 'fetch-lock-hook.ts'), join(root, 'scripts', 'importers', `${info.download.importer}.ts`), '--force', '--only', [...fichas.keys()].join(',')],
    { PUZEL_FETCH_LOCK: join(libDir, 'fetch-lock.json'), PUZEL_FETCH_HOSTS: [new URL(info.download.registry).host, new URL(info.url).host].join(','), PUZEL_FETCH_CHANGES: changes },
  )

  // la ficha manda en lo descriptivo; del autor vienen el código y sus dependencias
  let fetched = 0
  const missing: string[] = []
  const ids: string[] = []
  for (const [n, { item, demo }] of fichas) {
    const p = join(libDir, n, 'item.json')
    const fresh = existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as ItemInput) : null
    const ok = fresh && existsSync(join(libDir, n, fresh.files[0]!))
    const merged: ItemInput = { ...item }
    if (ok) {
      for (const k of FROM_SOURCE) (merged as Record<string, unknown>)[k] = (fresh as Record<string, unknown>)[k]
      fetched++
      ids.push(`${lib}/${n}`)
    } else missing.push(n)
    // demo propia (de Puzel) que el importer pudo pisar: se restaura
    if (demo && item.demo) writeFileSync(join(libDir, n, item.demo), demo)
    else if (ok && fresh.demo) merged.demo = fresh.demo
    writeFileSync(p, JSON.stringify(merged, null, 2) + '\n')
  }
  const changed = existsSync(changes) ? (JSON.parse(readFileSync(changes, 'utf8')) as string[]) : []
  rmSync(work, { recursive: true, force: true })
  if (changed.length) emit({ type: 'warn', message: `${changed.length} pieza(s) cambiaron en la fuente desde la versión fijada; revisa que se vean bien.` })
  if (code !== 0) emit({ type: 'warn', message: `El importer terminó con código ${code}.` })

  const build = await run(process.execPath, ['--import', 'tsx', join(root, 'scripts', 'build-manifest.ts')], {})
  if (build !== 0) throw new Error('No se pudo regenerar el manifest (ver arriba).')
  emit({
    type: 'done',
    message: `${info.title}: ${fetched} de ${fichas.size} piezas descargadas${missing.length ? `; ${missing.length} no están disponibles en la fuente` : ''}.`,
    total: fichas.size,
    fetched,
    missing,
    ids,
  })
}

main().catch((e: unknown) => {
  emit({ type: 'error', message: e instanceof Error ? e.message : String(e) })
  process.exitCode = 1
})
