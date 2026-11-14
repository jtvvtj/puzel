/**
 * Importer de Motion Primitives (https://motion-primitives.com · github.com/ibelick/motion-primitives · MIT).
 *   tsx scripts/importers/motion-primitives.ts [--only a,b]
 *
 * Lista de componentes: registry shadcn en https://motion-primitives.com/c/registry.json.
 * Código y demos: repo en GitHub (components/core/*.tsx, app/docs/<name>/*.tsx: se usa la primera demo
 * que muestra la página de docs). Hooks (`@/hooks/*`) se vendorizan dentro del item.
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
  readModule,
  runAll,
  writeLibrary,
  type LibResolver,
  type SourceFile,
} from './motion-libs/common'
import { OVERRIDES } from './motion-libs/overrides-motion-primitives'
import { polishMotionPrimitives } from './motion-primitives.polish'

const LIB = 'motion-primitives'
const REPO = 'ibelick/motion-primitives'
const args = parseArgs()

type Idx = { items: { name: string; title?: string; description?: string; dependencies?: string[]; files: { path: string }[] }[] }

const root = ensureRepo(REPO)
const index = await fetchJson<Idx>('https://motion-primitives.com/c/registry.json')

const resolver: LibResolver = (spec, { absolute }) => {
  const p = absolute ?? spec.replace(/^@\//, '')
  let m = p.match(/^components\/core\/([\w-]+)$/)
  if (m) return { reg: `${LIB}/${kebab(m[1]!)}` }
  m = p.match(/^hooks\/([\w-]+)$/)
  if (m) {
    const mod = readModule(join(root, 'hooks', m[1]!))
    if (mod) return { vendor: { fname: `${kebab(m[1]!)}${mod[0].match(/\.\w+$/)![0]}`, content: mod[1], origin: `hooks/${m[1]}` } }
  }
  return null
}

function demoFor(name: string): SourceFile | null {
  const custom = customDemo(LIB, name)
  if (custom) return custom
  const mdx = readIf(join(root, 'app', 'docs', name, 'page.mdx'))
  const first = mdx?.match(/filePath=['"]([^'"]+\.tsx)['"]/)?.[1]
  if (!first) return null
  const code = readIf(join(root, first))
  return code ? { fname: 'demo.tsx', content: code, origin: first } : null
}

writeLibrary(
  LIB,
  {
    title: 'Motion Primitives',
    url: 'https://motion-primitives.com',
    repo: 'https://github.com/ibelick/motion-primitives',
    license: 'MIT',
    notes: 'Primitivas de animación con Motion para React (Julien Thibeaut / ibelick). Solo componentes gratuitos del registry público.',
  },
  readIf(join(root, 'LICENCE.md')) ?? readIf(join(root, 'LICENSE'))!,
)

const jobs = index.items
  .filter((it) => !args.only || args.only.has(it.name))
  .map((it) => () => {
    const path = it.files[0]!.path
    const code = readIf(join(root, path))
    if (!code) return { id: `${LIB}/${it.name}`, ok: false, reason: `no se encontró ${path} en el repo` }
    const name = kebab(it.name)
    return buildItem(
      {
        library: LIB,
        name,
        title: it.title,
        description: it.description,
        categories: guessCategories(name, it.description),
        files: [{ fname: `${name}.tsx`, content: code, origin: path }],
        demo: demoFor(name),
        dependencies: (it.dependencies ?? []).filter((d) => d !== 'react-use-measure'),
        sourceUrl: `https://motion-primitives.com/docs/${name}`,
        repo: 'https://github.com/ibelick/motion-primitives',
        author: 'ibelick',
        tags: ['motion'],
        override: OVERRIDES[name],
      },
      resolver,
    )
  })

await runAll(LIB, jobs)

// etiquetas/defaults en español y demos traducidas (ver motion-primitives.polish.ts)
const polished = polishMotionPrimitives()
console.log(`motion-primitives (pulido): ${polished.props} props, ${polished.demos} demos`)
