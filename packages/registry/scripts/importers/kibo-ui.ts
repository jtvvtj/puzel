/**
 * Kibo UI — complemento de shadcn-directory.ts (github.com/shadcnblocks/kibo · MIT).
 *
 *   tsx scripts/importers/shadcn-directory.ts --lib kibo-ui   # componentes (registry.json)
 *   tsx scripts/importers/kibo-ui.ts [--force]                # demos + variantes desde el repo
 *
 * El registry público de Kibo no publica ejemplos; viven en `apps/docs/examples/*.tsx` del repo.
 *  - `<name>.tsx`            → demo.tsx del item <name> (si no tiene demo)
 *  - `<name>-<variante>.tsx` → item propio `<name>-<variante>` (exportName default, depende del item base)
 * Imports: `@repo/<x>` → `@reg/kibo-ui/<x>/<x>` · `@/components/ui/<x>` → `@reg/shadcn/<x>/<x>`.
 * Ejemplos con paquetes npm no instalados se descartan (postProcessItem).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ItemInput } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'
import { finalizeLibrary, guessCategories, listItems, postProcessItem, readItem, titleCase, writeItem } from './more-libs-common'

const LIB = 'kibo-ui'
const REPO = 'shadcnblocks/kibo'
const force = process.argv.includes('--force')
const libDir = join(ITEMS_DIR, LIB)

const gh = (path: string) => execFileSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const tree = JSON.parse(gh(`repos/${REPO}/git/trees/main?recursive=1`)) as { tree: { path: string; type: string }[] }
const examples = tree.tree.filter((t) => t.type === 'blob' && /^apps\/docs\/examples\/[\w-]+\.tsx$/.test(t.path)).map((t) => t.path)
const raw = (p: string) => Buffer.from((JSON.parse(gh(`repos/${REPO}/contents/${encodeURI(p)}`)) as { content: string }).content, 'base64').toString('utf8')

function rewrite(code: string): string {
  return code
    .replace(/(['"])@repo\/shadcn-ui\/components\/ui\/([\w-]+)\1/g, (_m, q: string, x: string) => `${q}@reg/shadcn/${x}/${x}${q}`)
    .replace(/(['"])@repo\/([\w-]+)\1/g, (_m, q: string, x: string) => `${q}@reg/${LIB}/${x}/${x}${q}`)
    .replace(/(['"])@\/components\/ui\/([\w-]+)\1/g, (_m, q: string, x: string) => `${q}@reg/shadcn/${x}/${x}${q}`)
    .replace(/(['"])@\/lib\/utils\1/g, '$1@reg/lib/utils$1')
    .replace(/(['"])framer-motion\1/g, '$1motion/react$1')
    // logos de ticker vía logo.dev requieren token → favicon público
    .replace(/https:\/\/img\.logo\.dev\/ticker\/\$\{(\w+)\}\?token=\$\{process\.env\.\w+\}&size=(\d+)&retina=true/g, 'https://www.google.com/s2/favicons?domain=${$1.toLowerCase()}.com&sz=64')
    .replace(/process\.env\.\w+/g, '""')
}

const bases = new Set(listItems(LIB))
const sortedBases = [...bases].sort((a, b) => b.length - a.length)
let demos = 0
const variants: string[] = []
const dropped: string[] = []
const today = new Date().toISOString().slice(0, 10)

for (const path of examples) {
  const name = path.split('/').pop()!.replace(/\.tsx$/, '')
  const base = bases.has(name) ? name : sortedBases.find((b) => name.startsWith(`${b}-`))
  if (!base) continue
  const code = rewrite(raw(path))
  if (name === base) {
    const dir = join(libDir, base)
    const item = readItem(dir)
    if (item.demo && !force) continue
    const backup = readFileSync(join(dir, 'item.json'), 'utf8')
    writeFileSync(join(dir, 'demo.tsx'), code)
    item.demo = 'demo.tsx'
    writeItem(dir, item)
    const r = await postProcessItem(dir)
    if (!r.ok) {
      rmSync(join(dir, 'demo.tsx'))
      writeFileSync(join(dir, 'item.json'), backup)
      dropped.push(`${base} (demo): ${r.reason}`)
      continue
    }
    const fixed = readItem(dir)
    fixed.files = fixed.files.filter((f) => f !== 'demo.tsx')
    writeItem(dir, fixed)
    demos++
    continue
  }
  // variante → item propio
  const dir = join(libDir, name)
  if (existsSync(join(dir, 'item.json')) && !force) continue
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `${name}.tsx`), code)
  const parent = readItem(join(libDir, base))
  const variant = name.slice(base.length + 1)
  const item: ItemInput = {
    name,
    title: `${parent.title} · ${titleCase(variant)}`,
    description: `Variante «${titleCase(variant)}» de ${parent.title} (Kibo UI).`,
    library: LIB,
    categories: parent.categories?.length ? parent.categories : guessCategories(base),
    tags: ['variante'],
    platforms: ['web'],
    runtime: 'react',
    exportName: 'default',
    files: [`${name}.tsx`],
    dependencies: [],
    registryDependencies: [`${LIB}/${base}`],
    props: {},
    defaultProps: {},
    preview: parent.preview,
    source: { ...parent.source, url: parent.source.url },
    status: 'untested',
    addedAt: today,
  }
  writeItem(dir, item)
  const r = await postProcessItem(dir)
  if (!r.ok) {
    rmSync(dir, { recursive: true, force: true })
    dropped.push(`${name}: ${r.reason}`)
    continue
  }
  variants.push(name)
}
finalizeLibrary(LIB, (n, why) => dropped.push(`${n}: ${why}`))
console.log(`kibo-ui: ${demos} demos · ${variants.length} variantes · ${dropped.length} descartados`)
for (const d of dropped) console.log(`  - ${d}`)
