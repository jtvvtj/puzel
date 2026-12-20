/**
 * Arma el motor que va dentro del instalador: Node, Puzel, la biblioteca y las páginas, en un solo archivo para Linux.
 * Corre desde la copia limpia (~/puzel), que no trae código de librerías que no se pueden repartir.
 *   tsx instalador/motor.mts <carpeta de salida>
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

const raiz = resolve(import.meta.dirname, '../../..')
const sale = resolve(process.argv[2] ?? join(raiz, 'apps/escritorio/dist'))
const t = join(sale, 'motor-arbol')
const version = (JSON.parse(readFileSync(join(raiz, 'apps/escritorio/package.json'), 'utf8')) as { version: string }).version
const corre = (c: string, a: string[], cwd = raiz) => execFileSync(c, a, { cwd, stdio: ['ignore', 'ignore', 'inherit'] })
for (const l of readdirSync(join(raiz, 'packages/registry/items'))) {
  const j = join(raiz, 'packages/registry/items', l, 'library.json')
  if (existsSync(j) && /"distribution": *"download"/.test(readFileSync(j, 'utf8')) && readdirSync(join(raiz, 'packages/registry/items', l), { recursive: true }).some((f) => /\.tsx$/.test(String(f)))) throw new Error(`${l} no se puede repartir: arma el motor desde la copia limpia.`)
}
rmSync(t, { recursive: true, force: true })
mkdirSync(t, { recursive: true })
const lleva = (f: string, sin?: RegExp) => cpSync(join(raiz, f), join(t, f), { recursive: true, filter: (x) => !/(^|\/)(node_modules|test|\.turbo|bench)(\/|$)/.test(relative(raiz, x)) && !sin?.test(x) })
for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md', 'packages/puzel', 'packages/exporter', 'packages/registry', 'packages/catalog/src', 'packages/catalog/package.json', 'data', 'tsconfig.base.json', 'pnpm-workspace.yaml']) if (existsSync(join(raiz, f))) lleva(f)
cpSync(join(raiz, 'apps/studio/dist'), join(t, 'studio'), { recursive: true })
// solo los paquetes que el motor usa, en la misma versión que se probó
const de = (pkg: string, desde: string) => (JSON.parse(readFileSync(join(raiz, desde, 'node_modules', pkg, 'package.json'), 'utf8')) as { version: string }).version
const puzel = JSON.parse(readFileSync(join(raiz, 'packages/puzel/package.json'), 'utf8')) as { dependencies: Record<string, string> }
const exporter = JSON.parse(readFileSync(join(raiz, 'packages/exporter/package.json'), 'utf8')) as { dependencies?: Record<string, string> }
const deps: Record<string, string> = {}
for (const [d, donde] of [[puzel.dependencies, 'packages/puzel'], [exporter.dependencies ?? {}, 'packages/exporter']] as const) for (const [n, v] of Object.entries(d)) if (!v.startsWith('workspace:')) deps[n] = de(n, donde)
for (const n of ['tsx', 'typescript', '@playwright/test']) deps[n] = de(n, '.')
writeFileSync(join(t, 'package.json'), JSON.stringify({ name: 'puzel-motor', private: true, type: 'module', version, dependencies: deps }, null, 2))
corre('npm', ['install', '--omit=dev', '--no-audit', '--no-fund', '--no-package-lock', '--silent'], t)
mkdirSync(join(t, 'node_modules/@tgh'), { recursive: true })
for (const p of ['exporter', 'registry', 'puzel', 'catalog']) symlinkSync(`../../packages/${p}`, join(t, 'node_modules/@tgh', p))
// el mismo Node con que se armó, con npm: la persona no tiene que instalar nada
const nodo = dirname(dirname(process.execPath))
for (const f of ['bin/node', 'LICENSE', 'lib/node_modules/npm']) cpSync(join(nodo, f), join(t, 'node', f), { recursive: true, verbatimSymlinks: true })
for (const x of ['npm', 'npx']) symlinkSync(`../lib/node_modules/npm/bin/${x}-cli.js`, join(t, 'node/bin', x))
mkdirSync(join(sale, 'motor'), { recursive: true })
corre('tar', ['-C', t, '-czf', join(sale, 'motor', 'motor.tar.gz'), '.'])
writeFileSync(join(sale, 'motor', 'version.json'), JSON.stringify({ version }))
console.log(`motor ${version}: ${Math.round(statSync(join(sale, 'motor', 'motor.tar.gz')).size / 1e6)} MB`)
