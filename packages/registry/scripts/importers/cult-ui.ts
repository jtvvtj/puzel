/**
 * Importer de Cult UI (https://www.cult-ui.com · github.com/nolly-studio/cult-ui · MIT).
 *   tsx scripts/importers/cult-ui.ts [--only a,b]
 *
 * Lista: registry shadcn público https://www.cult-ui.com/r/registry.json (solo componentes gratuitos;
 * Cult Pro no se publica ahí y se excluye). Código y demos: repo en GitHub (apps/www/registry/default/{ui,example}).
 */
import { join } from 'node:path'
import {
  buildItem,
  customDemo,
  ensureRepo,
  fetchJson,
  guessCategories,
  kebab,
  parseArgs,
  readIf,
  vendorFromRoot,
  runAll,
  writeLibrary,
  type LibResolver,
  type SourceFile,
} from './motion-libs/common'
import { OVERRIDES } from './motion-libs/overrides-cult-ui'

const LIB = 'cult-ui'
const REPO = 'nolly-studio/cult-ui'
const args = parseArgs()

type RegItem = { name: string; type: string; title?: string; description?: string; dependencies?: string[]; files: { path: string; type?: string }[] }
const root = ensureRepo(REPO)
const www = join(root, 'apps', 'www')
const index = await fetchJson<{ items: RegItem[] }>('https://www.cult-ui.com/r/registry.json')
const uiNames = new Set(index.items.filter((i) => i.type === 'registry:ui').map((i) => i.name))
const examples = index.items.filter((i) => i.type === 'registry:component')

const vendorFrom = (_kind: string, rel: string): ReturnType<LibResolver> => vendorFromRoot(www, rel)

const resolver: LibResolver = (spec, { absolute }) => {
  if (spec.startsWith('@/registry/default/lib/utils')) return { spec: '@reg/lib/utils' }
  const p = absolute ?? (spec.startsWith('@/') ? spec.slice(2) : null)
  if (!p) return null
  let m = p.match(/^registry\/default\/ui\/([\w-]+)$/)
  if (m) return uiNames.has(m[1]!) ? { reg: `${LIB}/${m[1]}` } : vendorFrom('ui', `registry/default/ui/${m[1]}`)
  m = p.match(/^registry\/default\/(example|block|hooks|lib)\/([\w./-]+)$/)
  if (m) return vendorFrom(m[1]!, `registry/default/${m[1]}/${m[2]}`)
  m = p.match(/^(components|hooks|lib)\/((?!ui\/)[\w./-]+)$/)
  if (m && m[2] !== 'utils') return vendorFrom(m[1]!, `${m[1]}/${m[2]}`)
  return null
}

function demoFor(name: string): SourceFile | null {
  const custom = customDemo(LIB, name)
  if (custom) return custom
  const ex =
    examples.find((e) => e.name === `${name}-demo`) ??
    examples.find((e) => e.name.startsWith(`${name}`) && e.name.endsWith('-demo')) ??
    examples.find((e) => e.name.startsWith(`${name}-demo`))
  if (!ex) return null
  const path = ex.files[0]!.path
  const code = readIf(join(www, path))
  return code ? { fname: 'demo.tsx', content: code, origin: path } : null
}

writeLibrary(
  LIB,
  {
    title: 'Cult UI',
    url: 'https://www.cult-ui.com',
    repo: 'https://github.com/nolly-studio/cult-ui',
    license: 'MIT',
    notes: 'Componentes animados para React/shadcn (Nolly Studio). Solo el registry gratuito; Cult Pro (pago) está excluido.',
  },
  readIf(join(root, 'LICENSE.md'))!,
)

const jobs = index.items
  .filter((it) => it.type === 'registry:ui' && (!args.only || args.only.has(it.name)))
  .map((it) => () => {
    const name = kebab(it.name)
    const files: SourceFile[] = []
    for (const f of it.files) {
      const code = readIf(join(www, f.path))
      if (code != null) files.push({ fname: f.path.split('/').pop()!, content: code, origin: f.path })
    }
    if (!files.length) return { id: `${LIB}/${name}`, ok: false, reason: 'sin archivos en el repo' }
    // archivo principal primero
    files.sort((a, b) => Number(kebab(b.fname.replace(/\.\w+$/, '')) === name) - Number(kebab(a.fname.replace(/\.\w+$/, '')) === name))
    return buildItem(
      {
        library: LIB,
        name,
        title: it.title,
        description: it.description,
        categories: guessCategories(name, it.description),
        files,
        demo: demoFor(it.name),
        dependencies: (it.dependencies ?? []).filter((d) => d !== 'react-use-measure'),
        sourceUrl: `https://www.cult-ui.com/docs/components/${name}`,
        repo: 'https://github.com/nolly-studio/cult-ui',
        author: 'Nolly Studio',
        override: OVERRIDES[name],
      },
      resolver,
    )
  })

await runAll(LIB, jobs)
