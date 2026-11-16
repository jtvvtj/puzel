/**
 * Importer de Eldora UI (https://www.eldoraui.site · github.com/karthikmudunuri/eldoraui · MIT).
 *   tsx scripts/importers/eldora-ui.ts [--only a,b]
 *
 * Lista: registry shadcn https://www.eldoraui.site/r/registry.json (registry:ui + registry:block).
 * Código y demos: repo en GitHub (apps/www/registry/{eldoraui,example,blocks}). Los blocks (páginas con
 * varios archivos) se aplanan en la carpeta del item; su `page.tsx` pasa a ser `<name>.tsx`.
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
  runAll,
  vendorFromRoot,
  writeLibrary,
  type LibResolver,
  type SourceFile,
} from './motion-libs/common'
import { OVERRIDES } from './motion-libs/overrides-eldora-ui'

const LIB = 'eldora-ui'
const REPO = 'karthikmudunuri/eldoraui'
const args = parseArgs()

type RegItem = { name: string; type: string; title?: string; description?: string; dependencies?: string[]; files: { path: string; type?: string }[] }
const root = ensureRepo(REPO)
const www = join(root, 'apps', 'www')
const index = await fetchJson<{ items: RegItem[] }>('https://www.eldoraui.site/r/registry.json')
const regNames = new Set(index.items.filter((i) => i.type === 'registry:ui' || i.type === 'registry:block').map((i) => i.name))
const examples = index.items.filter((i) => i.type === 'registry:example')

const resolver: LibResolver = (spec, { absolute }) => {
  const p = absolute ?? (spec.startsWith('@/') ? spec.slice(2) : null)
  if (!p) return null
  if (p === 'registry/lib/utils' || p === 'lib/utils') return { spec: '@reg/lib/utils' }
  let m = p.match(/^registry\/eldoraui\/([\w-]+)$/)
  if (m) return regNames.has(m[1]!) ? { reg: `${LIB}/${m[1]}` } : vendorFromRoot(www, p)
  m = p.match(/^registry\/blocks\/([\w-]+)(?:\/page)?$/)
  if (m && regNames.has(m[1]!)) return { reg: `${LIB}/${m[1]}` }
  if (/^registry\/(blocks|example|lib)\//.test(p)) return vendorFromRoot(www, p)
  m = p.match(/^(components|hooks|lib)\/((?!ui\/)[\w./-]+)$/)
  if (m) return vendorFromRoot(www, p)
  return null
}

function demoFor(name: string): SourceFile | null {
  const custom = customDemo(LIB, name)
  if (custom) return custom
  const ex = examples.find((e) => e.name === `${name}-demo`)
  if (!ex) return null
  const path = ex.files[0]!.path
  const code = readIf(join(www, path))
  return code ? { fname: 'demo.tsx', content: code, origin: path } : null
}

const BLOCK_CAT: Record<string, Parameters<typeof guessCategories>[2]> = {
  header: 'hero',
  'logo-cloud': 'carousel',
  testimonal: 'testimonial',
  features: 'feature',
  cta: 'cta',
  pricing: 'pricing',
  footer: 'footer',
}

writeLibrary(
  LIB,
  {
    title: 'Eldora UI',
    url: 'https://www.eldoraui.site',
    repo: 'https://github.com/karthikmudunuri/eldoraui',
    license: 'MIT',
    notes: 'Componentes animados y bloques de landing (Karthikeya Varma Mudunuri). Solo el registry gratuito.',
  },
  readIf(join(root, 'LICENSE.md'))!,
)

const jobs = index.items
  .filter((it) => (it.type === 'registry:ui' || it.type === 'registry:block') && (!args.only || args.only.has(it.name)))
  .map((it) => () => {
    const name = kebab(it.name)
    const isBlock = it.type === 'registry:block'
    const files: SourceFile[] = []
    for (const f of it.files) {
      const code = readIf(join(www, f.path))
      if (code == null) continue
      const leaf = f.path.split('/').pop()!
      files.push({ fname: isBlock && /^page\.tsx$/.test(leaf) ? `${name}.tsx` : leaf, content: code, origin: f.path })
    }
    if (!files.length) return { id: `${LIB}/${name}`, ok: false, reason: 'sin archivos en el repo' }
    files.sort((a, b) => Number(kebab(b.fname.replace(/\.\w+$/, '')) === name) - Number(kebab(a.fname.replace(/\.\w+$/, '')) === name))
    const hint = isBlock ? BLOCK_CAT[name.replace(/-\d+$/, '')] : undefined
    return buildItem(
      {
        library: LIB,
        name,
        title: it.title && it.title !== it.name ? it.title : undefined,
        description: it.description,
        categories: guessCategories(name, it.description, hint),
        files,
        demo: isBlock ? customDemo(LIB, name) : demoFor(it.name),
        dependencies: (it.dependencies ?? []).filter((d) => d !== 'react'),
        isBlock,
        sourceUrl: isBlock ? `https://www.eldoraui.site/blocks` : `https://www.eldoraui.site/docs/components/${name}`,
        repo: 'https://github.com/karthikmudunuri/eldoraui',
        author: 'Karthikeya Varma Mudunuri',
        tags: isBlock ? ['block'] : [],
        override: OVERRIDES[name],
      },
      resolver,
    )
  })

await runAll(LIB, jobs)
