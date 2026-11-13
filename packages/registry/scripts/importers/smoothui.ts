/**
 * Importer de SmoothUI (https://smoothui.dev · github.com/educlopez/smoothui · MIT).
 *   tsx scripts/importers/smoothui.ts [--only a,b]
 *
 * Lista y código: registry shadcn https://smoothui.dev/r/registry.json (trae el contenido inline).
 * Demos: repo en GitHub (apps/docs/examples/<name>.tsx). Paquetes internos (`lib`, `shared`,
 * `@smoothui/data`) se vendorizan dentro de cada item que los usa.
 * Los tokens de diseño (colores brand/smooth, utilidades focus-ring, overlay-surface…) viven en el item
 * `smoothui/tokens`, cuyo theme.css se compila globalmente.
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
  registryCss,
  runAll,
  vendorFromRoot,
  writeLibrary,
  type LibResolver,
  type RegistryCss,
  type SourceFile,
} from './motion-libs/common'
import { OVERRIDES } from './motion-libs/overrides-smoothui'

const LIB = 'smoothui'
const REPO = 'educlopez/smoothui'
const args = parseArgs()

type RegItem = RegistryCss & {
  name: string
  type: string
  title?: string
  description?: string
  dependencies?: string[]
  files?: { path: string; content?: string; type?: string; target?: string }[]
}
const root = ensureRepo(REPO)
const index = await fetchJson<{ items: RegItem[] }>('https://smoothui.dev/r/registry.json')
const tokens = await fetchJson<RegItem>('https://smoothui.dev/r/tokens.json')
const EXCLUDE = new Set(['cli', 'data', 'lib', 'shared', 'skill'])
const items = index.items.filter((i) => (i.type === 'registry:ui' || i.type === 'registry:block') && !EXCLUDE.has(i.name))
const names = new Set(items.map((i) => i.name))

function makeResolver(siblings: Map<string, string>): LibResolver {
  return (spec, { absolute }) => {
    if (absolute) {
      if (absolute.startsWith('registry:')) {
        for (const ext of ['', '.tsx', '.ts', '.css']) if (siblings.has(absolute + ext)) return { vendor: { fname: (absolute + ext).split('/').pop()!, content: siblings.get(absolute + ext)!, origin: absolute + ext } }
        return null
      }
      const sib = absolute.match(/^([\w-]+)(?:\/index)?$/)
      if (sib && names.has(sib[1]!)) return { reg: `${LIB}/${sib[1]}` }
      const c = absolute.match(/^packages\/smoothui\/components\/([\w-]+)(?:\/index)?$/)
      if (c && names.has(c[1]!)) return { reg: `${LIB}/${c[1]}` }
      return vendorFromRoot(root, absolute)
    }
    if (spec === '@repo/smoothui-utils' || spec === '@repo/smoothui-utils/cn') return { spec: '@reg/lib/utils' }
    let m = spec.match(/^@\/components\/smoothui\/lib\/([\w-]+)$/) ?? spec.match(/^@repo\/smoothui\/lib\/([\w-]+)$/)
    if (m) return vendorFromRoot(root, m[1] === 'use-fluid-hover' ? 'packages/smoothui/hooks/use-fluid-hover' : `packages/smoothui/lib/${m[1]}`)
    m = spec.match(/^@repo\/smoothui\/hooks\/([\w-]+)$/)
    if (m) return vendorFromRoot(root, `packages/smoothui/hooks/${m[1]}`)
    if (spec === '@/components/smoothui/shared' || spec === '@repo/smoothui/blocks/shared') return vendorFromRoot(root, 'packages/smoothui/blocks/shared/index', 'shared.ts')
    m = spec.match(/^@\/components\/smoothui\/([\w-]+)$/) ?? spec.match(/^@repo\/smoothui\/components\/([\w-]+)(?:\/.*)?$/)
    if (m && names.has(m[1]!)) return { reg: `${LIB}/${m[1]}` }
    m = spec.match(/^@repo\/smoothui\/blocks\/[\w-]+\/([\w-]+)$/)
    if (m && names.has(m[1]!)) return { reg: `${LIB}/${m[1]}` }
    if (spec === '@/lib/smoothui-data' || spec === '@smoothui/data') return vendorFromRoot(root, 'packages/data/index', 'smoothui-data.ts')
    m = spec.match(/^(?:@\/lib\/smoothui-data|@smoothui\/data)\/([\w-]+)$/)
    if (m) return vendorFromRoot(root, `packages/data/${m[1]}`)
    m = spec.match(/^@repo\/shadcn-ui\/components\/(?:ui\/)?([\w-]+)$/)
    if (m) return { regPath: `@reg/shadcn/${m[1]}/${m[1]}` }
    m = spec.match(/^@docs\/(.+)$/)
    if (m) return vendorFromRoot(join(root, 'apps', 'docs'), m[1]!)
    return null
  }
}

function demoFor(name: string): SourceFile | null {
  const custom = customDemo(LIB, name)
  if (custom) return custom
  const path = `apps/docs/examples/${name}.tsx`
  const code = readIf(join(root, path))
  return code ? { fname: 'demo.tsx', content: code, origin: path } : null
}

const BLOCK_CAT: Record<string, Parameters<typeof guessCategories>[2]> = {
  header: 'hero',
  'logo-cloud': 'carousel',
  testimonials: 'testimonial',
  features: 'feature',
  cta: 'cta',
  pricing: 'pricing',
  footer: 'footer',
  faq: 'faq',
  stats: 'chart',
  team: 'avatar',
}

writeLibrary(
  LIB,
  {
    title: 'SmoothUI',
    url: 'https://smoothui.dev',
    repo: 'https://github.com/educlopez/smoothui',
    license: 'MIT',
    notes: 'Componentes React con animaciones suaves (Eduardo Calvo). Los tokens de color/utilidades viven en smoothui/tokens.',
  },
  readIf(join(root, 'LICENSE'))!,
)

// --- item de tokens (paleta + utilidades globales) ---
const TOKENS_TSX = `import { cn } from '@reg/lib/utils'

const BRAND = ['brand', 'brand-secondary', 'brand-light', 'brand-lighter', 'brand-ink'] as const
const STATUS = ['blue', 'amber', 'green', 'success', 'warning', 'info', 'destructive'] as const
const SMOOTH = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950', '1000'] as const

export type SmoothuiTokensProps = {
  /** Título de la paleta */
  title?: string
  /** Mostrar la escala neutra smooth-50…1000 */
  showNeutrals?: boolean
  className?: string
}

/** Paleta de tokens de SmoothUI: brand, colores de estado y la escala neutra (cambia con el modo oscuro). */
export function SmoothuiTokens({ title = 'Tokens de SmoothUI', showNeutrals = true, className }: SmoothuiTokensProps) {
  return (
    <div className={cn('w-full max-w-xl space-y-4 rounded-2xl border bg-background p-5 text-foreground shadow-sm', className)}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-medium text-on-brand">brand</span>
      </div>
      <Row label="Marca" names={BRAND.map((n) => \`--color-\${n}\`)} />
      <Row label="Estado" names={STATUS.map((n) => (n === 'destructive' ? '--color-destructive' : \`--color-\${n}\`))} />
      {showNeutrals && <Row label="Neutros" names={SMOOTH.map((n) => \`--color-smooth-\${n}\`)} small />}
    </div>
  )
}

function Row({ label, names, small }: { label: string; names: string[]; small?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {names.map((v) => (
          <div key={v} title={v} className={cn('rounded-md border border-black/5 shadow-inner dark:border-white/10', small ? 'size-7' : 'h-9 w-14')} style={{ background: \`var(\${v})\` }} />
        ))}
      </div>
    </div>
  )
}
`

const jobs: (() => ReturnType<typeof buildItem>)[] = []
if (!args.only || args.only.has('tokens'))
  jobs.push(() =>
    buildItem(
      {
        library: LIB,
        name: 'tokens',
        title: 'Tokens de diseño',
        description: 'Paleta y utilidades globales de SmoothUI (brand, estados, escala neutra smooth, focus-ring, overlay-surface). Necesario para el resto de componentes de SmoothUI.',
        categories: ['misc'],
        files: [{ fname: 'tokens.tsx', content: TOKENS_TSX, origin: 'custom:tokens' }],
        css: registryCss(tokens),
        sourceUrl: 'https://smoothui.dev/r/tokens.json',
        repo: 'https://github.com/educlopez/smoothui',
        author: 'Eduardo Calvo',
        tags: ['tokens', 'theme'],
        override: {
          props: { title: { type: 'text', label: 'Título', default: 'Tokens de SmoothUI' }, showNeutrals: { type: 'boolean', label: 'Mostrar neutros', default: true } },
          preview: { height: 340, layout: 'centered', theme: 'both' },
          ...OVERRIDES.tokens,
        },
      },
      makeResolver(new Map()),
    ),
  )

for (const it of items) {
  if (args.only && !args.only.has(it.name)) continue
  jobs.push(() => {
    const name = kebab(it.name)
    const isBlock = it.type === 'registry:block'
    const siblings = new Map<string, string>()
    const files: SourceFile[] = []
    for (const f of it.files ?? []) {
      if (f.content == null || /(__tests__|\.test\.|\.stories\.)/.test(f.path)) continue
      const leaf = f.path.split('/').pop()!
      const origin = `registry:${name}/${f.path}`
      siblings.set(origin, f.content)
      files.push({ fname: /^index\.tsx?$/.test(leaf) ? `${name}.tsx` : leaf, content: f.content, origin })
    }
    if (!files.length) return { id: `${LIB}/${name}`, ok: false, reason: 'sin archivos' }
    files.sort((a, b) => Number(b.fname === `${name}.tsx`) - Number(a.fname === `${name}.tsx`))
    const hint = isBlock ? BLOCK_CAT[name.replace(/-\d+$/, '')] : undefined
    return buildItem(
      {
        library: LIB,
        name,
        title: it.title,
        description: it.description,
        categories: guessCategories(name, it.description, hint),
        files,
        demo: demoFor(name),
        dependencies: it.dependencies ?? [],
        css: registryCss({ css: it.css, cssVars: it.cssVars }),
        isBlock,
        sourceUrl: isBlock ? `https://smoothui.dev/blocks` : `https://smoothui.dev/docs/components/${name}`,
        repo: 'https://github.com/educlopez/smoothui',
        author: 'Eduardo Calvo',
        tags: isBlock ? ['block'] : [],
        override: OVERRIDES[name],
      },
      makeResolver(siblings),
    )
  })
}

await runAll(LIB, jobs)
