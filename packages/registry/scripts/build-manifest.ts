/**
 * Recorre items/<library>/library.json + items/<library>/<name>/item.json,
 * valida con Zod, verifica archivos y licencias, y escribe dist/manifest.json (completo),
 * dist/manifest-index.json (índice liviano del libro) y dist/manifest/<library>.json (detalle por librería).
 *   tsx scripts/build-manifest.ts          → valida + escribe
 *   tsx scripts/build-manifest.ts --check  → solo valida (exit 1 si hay errores)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync as writeRaw } from 'node:fs'

/** escritura atómica (varios agentes regeneran el manifest en paralelo) */
const writeFileSync = (p: string, data: string) => {
  const tmp = `${p}.${process.pid}.tmp`
  writeRaw(tmp, data)
  renameSync(tmp, p)
}
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { excluida } from './importers/excluidas'
import { itemSchema, libraryLicenseSchema, splitManifest, type Manifest, type ManifestEntry, type LibraryInfo } from '../src/schema'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const itemsDir = join(root, 'items')
const check = process.argv.includes('--check')
const errors: string[] = []
const libraries: LibraryInfo[] = []
const items: ManifestEntry[] = []

const isDir = (p: string) => existsSync(p) && statSync(p).isDirectory()

for (const lib of readdirSync(itemsDir).sort()) {
  const libDir = join(itemsDir, lib)
  if (!isDir(libDir)) continue
  const libJson = join(libDir, 'library.json')
  if (!existsSync(libJson)) {
    errors.push(`${lib}: falta library.json`)
    continue
  }
  const libParsed = libraryLicenseSchema.safeParse(JSON.parse(readFileSync(libJson, 'utf8')))
  if (!libParsed.success) {
    errors.push(`${lib}/library.json: ${libParsed.error.message}`)
    continue
  }
  if (!existsSync(join(libDir, 'LICENSE'))) errors.push(`${lib}: falta LICENSE (texto de licencia de la fuente)`)
  libraries.push(libParsed.data)

  for (const name of readdirSync(libDir).sort()) {
    const dir = join(libDir, name)
    if (!isDir(dir)) continue
    if (excluida(lib, name)) errors.push(`${lib}/${name}: está en importers/excluidas.ts (copia de una pieza que no se puede redistribuir)`)
    const itemJson = join(dir, 'item.json')
    if (!existsSync(itemJson)) {
      errors.push(`${lib}/${name}: falta item.json`)
      continue
    }
    let raw: unknown
    try {
      raw = JSON.parse(readFileSync(itemJson, 'utf8'))
    } catch (e) {
      errors.push(`${lib}/${name}/item.json: JSON inválido (${(e as Error).message})`)
      continue
    }
    const parsed = itemSchema.safeParse(raw)
    if (!parsed.success) {
      errors.push(`${lib}/${name}/item.json: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`)
      continue
    }
    const item = parsed.data
    if (item.library !== lib) errors.push(`${lib}/${name}: library="${item.library}" no coincide con la carpeta`)
    if (item.name !== name) errors.push(`${lib}/${name}: name="${item.name}" no coincide con la carpeta`)
    const own = [...item.files, item.demo, item.css, item.tailwindCss].filter(Boolean) as string[]
    // librería descargable sin descargar: la ficha sola es válida (el código lo baja cada usuario desde el autor)
    if (libParsed.data.distribution === 'download' && !existsSync(join(dir, item.files[0]!))) {
      items.push({ ...item, id: `${lib}/${name}`, dir: relative(root, dir), remote: true })
      continue
    }
    for (const f of own) {
      if (!existsSync(join(dir, f))) errors.push(`${lib}/${name}: archivo inexistente ${f}`)
    }
    // exportName con nombre que en realidad es `export default function X`: el Studio lo tolera (cae a default) pero
    // el exportador y Puzel generarían `import { X }`, que no compila
    const main = item.files[0] && /\.(t|j)sx?$/.test(item.files[0]) && existsSync(join(dir, item.files[0])) ? readFileSync(join(dir, item.files[0]), 'utf8') : null
    if (main && item.exportName !== 'default') {
      const en = item.exportName.replace(/[$]/g, '\\$')
      const named = new RegExp(`export\\s+(?:declare\\s+)?(?:async\\s+)?(?:function\\*?|const|let|var|class)\\s+${en}\\b|export\\s*\\{[^}]*\\b${en}\\b`).test(main)
      if (!named && new RegExp(`export\\s+default\\s+(?:async\\s+)?(?:function|class)\\s+${en}\\b`).test(main))
        errors.push(`${lib}/${name}: «${item.exportName}» es el export default de ${item.files[0]}: usa "exportName": "default"`)
    }
    items.push({ ...item, id: `${lib}/${name}`, dir: relative(root, dir) })
  }
}

// imports: @reg/* deben existir y los paquetes npm deben estar instalados en @puzel/registry
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const installed = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
const BUILTIN = new Set(['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client'])
const resolveReg = (spec: string) => {
  const rel = spec.startsWith('@reg/lib/') ? join(root, 'lib', spec.slice(9)) : join(itemsDir, spec.slice(5))
  return ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts'].some((ext) => existsSync(rel + ext) && statSync(rel + ext).isFile())
}
const missingPkgs = new Map<string, string[]>()
for (const it of items) {
  if (it.remote) continue
  for (const f of [...it.files, it.demo].filter(Boolean) as string[]) {
    if (!/\.(t|j)sx?$/.test(f)) continue
    const code = readFileSync(join(root, it.dir, f), 'utf8')
    for (const m of code.matchAll(/(?:from\s+|import\s+|import\()['"]([^'"]+)['"]/g)) {
      const spec = m[1]!
      if (spec.startsWith('.')) {
        if (!['', '.tsx', '.ts', '.jsx', '.js', '.css'].some((e) => existsSync(join(root, it.dir, spec + e))))
          errors.push(`${it.id}/${f}: import relativo inexistente "${spec}"`)
      } else if (spec.startsWith('@reg/')) {
        if (!resolveReg(spec)) errors.push(`${it.id}/${f}: import inexistente "${spec}"`)
      } else if (spec.startsWith('@/')) {
        errors.push(`${it.id}/${f}: alias sin reescribir "${spec}" (usar @reg/...)`)
      } else {
        const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!
        if (!BUILTIN.has(spec) && name !== 'react' && name !== 'react-dom' && !installed.has(name))
          missingPkgs.set(name, [...(missingPkgs.get(name) ?? []), it.id])
      }
    }
  }
}
for (const [name, users] of missingPkgs)
  errors.push(`paquete npm no instalado en @puzel/registry: "${name}" (usado por ${[...new Set(users)].slice(0, 5).join(', ')})`)

const ids = new Set(items.map((i) => i.id))
for (const it of items)
  for (const dep of it.registryDependencies)
    if (!ids.has(dep) && !it.remote) errors.push(`${it.id}: registryDependency inexistente ${dep}`)

if (errors.length) {
  console.error(`✖ ${errors.length} error(es) en el registry:\n  - ` + errors.join('\n  - '))
  process.exit(1)
}

const manifest: Manifest = { generatedAt: new Date().toISOString(), libraries, items }
if (!check) {
  mkdirSync(join(root, 'dist'), { recursive: true })
  writeFileSync(join(root, 'dist', 'manifest.json'), JSON.stringify(manifest))
  // el Studio carga un índice liviano (grilla, búsqueda, ⌘K) y el detalle de cada librería bajo demanda
  const { index, byLibrary } = splitManifest(manifest)
  writeFileSync(join(root, 'dist', 'manifest-index.json'), JSON.stringify(index))
  const libDir = join(root, 'dist', 'manifest')
  rmSync(libDir, { recursive: true, force: true })
  mkdirSync(libDir, { recursive: true })
  for (const [lib, entries] of byLibrary) writeFileSync(join(libDir, `${lib}.json`), JSON.stringify(entries))
  // loaders de módulos y fuentes por librería: el preview de un item no carga el mapa de las 48 librerías
  const loadersDir = join(root, 'dist', 'loaders')
  rmSync(loadersDir, { recursive: true, force: true })
  mkdirSync(loadersDir, { recursive: true })
  for (const lib of byLibrary.keys())
    writeFileSync(
      join(loadersDir, `${lib}.ts`),
      [
        '// generado por build-manifest.ts — no editar',
        `export const modules = import.meta.glob('../../items/${lib}/*/*.{tsx,jsx,ts}')`,
        `export const sources = import.meta.glob('../../items/${lib}/*/*.{tsx,jsx,ts,css,json}', { query: '?raw', import: 'default' })`,
        '',
      ].join('\n'),
    )
  // CSS global para Tailwind v4: escanea las clases de todos los items + importa sus theme.css
  const css = [
    '/* generado por build-manifest.ts — no editar */',
    '@source "../items";',
    '@source "../lib";',
    ...items
      .filter((i) => i.tailwindCss && i.status !== 'broken' && !i.remote)
      .map((i) => `@import "../${i.dir}/${i.tailwindCss}";`),
  ].join('\n')
  writeFileSync(join(root, 'dist', 'registry.css'), css + '\n')
}
const byStatus = items.reduce<Record<string, number>>((a, i) => {
  const k = i.remote ? 'remote' : i.status
  a[k] = (a[k] ?? 0) + 1
  return a
}, {})
console.log(`✔ ${items.length} componentes · ${libraries.length} librerías · ${JSON.stringify(byStatus)}${check ? ' (check)' : ' → dist/manifest.json'}`)
