/**
 * Importer de Tailark (https://tailark.com · github.com/tailark/blocks · MIT, verificado en LICENCE.md).
 *
 *   tsx scripts/importers/tailark.ts [--only dusk-hero-section-2,...] [--kit dusk]
 *
 * Fuente: el árbol del repo vía `gh api` (sin clonar) + archivos sueltos por raw.githubusercontent.com,
 * con cache en $TGH_IMPORT_CACHE o <carpeta temporal del sistema>/tailark-cache. Se usa la base **Radix** (la misma de
 * nuestro shadcn new-york-v4); la base "Base UI" es idéntica en diseño y se omite para no duplicar.
 *
 * Qué se importa (solo el registry open source; Tailark Pro no se toca):
 *  - `<kit>-<ui>`      UI estilada de cada kit (dusk/mist/veil): button, card, input… → items propios
 *  - `brand-logos`     los SVG de marcas de registry/core/ui/svgs en un solo item (un archivo por logo)
 *  - `<kit>-<categoría>-<n>`  cada bloque (hero, features, pricing, footer…)
 *  - `<kit>-landing-<n>`      páginas completas (solo kit dusk)
 * Reescrituras:
 *  - @/registry/core/lib/utils → @reg/lib/utils
 *  - @/registry/core/ui/motion-primitives/x → @reg/motion-primitives/x/x (misma API)
 *  - @/registry/core/ui/magicui/x → @reg/magicui/x/x
 *  - @/registry/core/ui/svgs/x → @reg/tailark/brand-logos/x
 *  - @/registry/bases/radix/<kit>/ui/x → @reg/tailark/<kit>-x/x
 *  - hooks y archivos hermanos del bloque (header, logo-cloud, …) → se copian dentro del item
 *  - imágenes de /public → URL absoluta a raw.githubusercontent.com (mismo repo MIT)
 *  - next/image, next/link → shims (postProcessItem)
 * Cada kit tiene su paleta: se inyecta aislada vía `styles.css` (campo `css`).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix } from 'node:path'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR } from './shadcn-registry'
import { finalizeLibrary, postProcessItem } from './more-libs-common'
import { uiExtras } from './tailark-ui-demos'

const LIB = 'tailark'
const REPO = 'tailark/blocks'
const REF = 'main'
const RAW = `https://raw.githubusercontent.com/${REPO}/${REF}`
const CACHE = process.env.TGH_IMPORT_CACHE ? join(process.env.TGH_IMPORT_CACHE, 'tailark') : join(tmpdir(), 'tailark-cache')
const LIB_DIR = join(ITEMS_DIR, LIB)
const TODAY = new Date().toISOString().slice(0, 10)

const argv = process.argv.slice(2)
const argVal = (k: string) => {
  const i = argv.indexOf(k)
  return i >= 0 ? argv[i + 1] : undefined
}
const ONLY = argVal('--only') ? new Set(argVal('--only')!.split(',')) : null
const KIT_FILTER = argVal('--kit')

const KITS = ['dusk', 'mist', 'veil'] as const
type Kit = (typeof KITS)[number]

const NUM: Record<string, string> = {
  one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15',
}
const titleize = (s: string) => s.split('-').map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' ')

// ───────────────────────── fuente ─────────────────────────
mkdirSync(CACHE, { recursive: true })
const treeFile = join(CACHE, 'tree.json')
if (!existsSync(treeFile)) writeFileSync(treeFile, execFileSync('gh', ['api', `repos/${REPO}/git/trees/${REF}?recursive=1`], { maxBuffer: 64 << 20 }))
const tree = (JSON.parse(readFileSync(treeFile, 'utf8')) as { tree: { path: string; type: string }[] }).tree
const ALL = new Set(tree.filter((t) => t.type === 'blob').map((t) => t.path))

async function src(path: string): Promise<string> {
  const p = join(CACHE, 'files', path)
  if (existsSync(p)) return readFileSync(p, 'utf8')
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`${RAW}/${path}`)
      if (!r.ok) throw new Error(`HTTP ${r.status} ${path}`)
      const t = await r.text()
      mkdirSync(dirname(p), { recursive: true })
      writeFileSync(p, t)
      return t
    } catch (e) {
      if (i === 3) throw e
      await new Promise((res) => setTimeout(res, 800 * (i + 1)))
    }
  }
  throw new Error('inalcanzable')
}

/** "@/registry/…" sin extensión → ruta real del repo */
function resolveRepo(spec: string): string | null {
  const base = spec.replace(/^@\//, '')
  for (const ext of ['.tsx', '.ts', '/index.tsx', '/index.ts']) if (ALL.has(base + ext)) return base + ext
  return null
}

// ───────────────────────── temas por kit ─────────────────────────
const alpha = (v: string, pct: string) => `color-mix(in oklab, ${v} ${pct}, transparent)`
const THEMES: Record<Kit, { light: Record<string, string>; dark?: Record<string, string>; theme: 'light' | 'dark' | 'both' }> = {
  // dusk: siempre oscuro (tema por defecto de tailark.com)
  dusk: {
    theme: 'dark',
    light: {
      background: 'oklch(0.141 0.005 285.823)',
      foreground: 'oklch(1 0 0)',
      card: 'color-mix(in oklab, oklch(0.274 0.006 286.033) 55%, #000)',
      'card-foreground': 'oklch(1 0 0)',
      popover: 'oklch(0.141 0.005 285.823)',
      'popover-foreground': 'oklch(1 0 0)',
      primary: 'oklch(1 0 0)',
      'primary-foreground': 'oklch(0.141 0.005 285.823)',
      secondary: 'oklch(0.274 0.006 286.033)',
      'secondary-foreground': 'oklch(1 0 0)',
      muted: 'oklch(0.274 0.006 286.033)',
      'muted-foreground': 'oklch(0.705 0.015 286.067)',
      accent: 'oklch(0.274 0.006 286.033)',
      'accent-foreground': 'oklch(1 0 0)',
      destructive: 'oklch(0.577 0.245 27.325)',
      input: 'oklch(0.274 0.006 286.033)',
      ring: 'oklch(1 0 0)',
      border: alpha('oklch(1 0 0)', '7.5%'),
      radius: '0.5rem',
    },
  },
  // mist: claro, acento índigo (idéntico en oscuro)
  mist: {
    theme: 'light',
    light: {
      background: 'oklch(1 0 0)',
      foreground: 'oklch(0.141 0.005 285.823)',
      card: 'oklch(1 0 0)',
      'card-foreground': 'oklch(0.141 0.005 285.823)',
      popover: 'oklch(1 0 0)',
      'popover-foreground': 'oklch(0.141 0.005 285.823)',
      primary: 'oklch(0.585 0.233 277.117)',
      'primary-foreground': 'oklch(1 0 0)',
      secondary: 'oklch(0.93 0.034 272.788)',
      'secondary-foreground': 'oklch(0.511 0.262 276.966)',
      muted: 'oklch(0.967 0.001 286.375)',
      'muted-foreground': 'oklch(0.442 0.017 285.786)',
      accent: 'oklch(0.37 0.013 285.805)',
      'accent-foreground': 'oklch(1 0 0)',
      destructive: 'oklch(0.577 0.245 27.325)',
      border: 'oklch(0.92 0.004 286.32)',
      input: 'oklch(0.92 0.004 286.32)',
      ring: 'oklch(0.585 0.233 277.117)',
      radius: '0.625rem',
    },
  },
  // veil: cálido/beige con variante oscura
  veil: {
    theme: 'both',
    light: {
      background: 'oklch(0.9779 0.0042 56.38)',
      foreground: 'oklch(0.3421 0.0379 61.15)',
      card: 'oklch(1 0 0)',
      'card-foreground': 'oklch(0.3421 0.0379 61.15)',
      popover: 'oklch(1 0 0)',
      'popover-foreground': 'oklch(0.3421 0.0379 61.15)',
      primary: 'oklch(0.5967 0.0558 61.59)',
      'primary-foreground': 'oklch(0.1448 0 0)',
      secondary: alpha('oklch(0.5967 0.0558 61.59)', '15%'),
      'secondary-foreground': 'oklch(0.3421 0.0379 61.15)',
      muted: alpha('oklch(0.3421 0.0379 61.15)', '5%'),
      'muted-foreground': 'oklch(0.4563 0.0061 48.59)',
      accent: 'oklch(0.9068 0.0112 89.73)',
      'accent-foreground': 'oklch(0.3467 0.0231 86.12)',
      destructive: 'oklch(0.577 0.245 27.325)',
      border: alpha('oklch(0.3421 0.0379 61.15)', '7.5%'),
      input: alpha('oklch(0.3421 0.0379 61.15)', '20%'),
      ring: 'oklch(0.5967 0.0558 61.59)',
      radius: '0.625rem',
    },
    dark: {
      background: 'oklch(0.1448 0 0)',
      foreground: 'oklch(0.9027 0.0137 60.56)',
      card: 'oklch(0.1924 0.0016 17.3)',
      'card-foreground': 'oklch(0.9027 0.0137 60.56)',
      popover: 'oklch(0.1924 0.0016 17.3)',
      'popover-foreground': 'oklch(0.9027 0.0137 60.56)',
      primary: 'oklch(0.5967 0.0558 61.59)',
      'primary-foreground': 'oklch(1 0 0)',
      secondary: alpha('oklch(0.5967 0.0558 61.59)', '10%'),
      'secondary-foreground': 'oklch(0.9027 0.0137 60.56)',
      muted: 'oklch(0.1448 0 0)',
      'muted-foreground': 'oklch(0.7262 0.0037 67.77)',
      accent: 'oklch(0.37 0.013 285.805)',
      'accent-foreground': 'oklch(1 0 0)',
      destructive: 'oklch(0.577 0.245 27.325)',
      border: alpha('oklch(0.9027 0.0137 60.56)', '7.5%'),
      input: alpha('oklch(0.9027 0.0137 60.56)', '15%'),
      ring: 'oklch(0.5967 0.0558 61.59)',
    },
  },
}

function themeCss(kit: Kit): string {
  const t = THEMES[kit]
  const block = (vars: Record<string, string>) => Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`).join('\n')
  const dark = t.dark ?? t.light
  return [
    `/* Paleta del kit "${kit}" de Tailark (app/globals.css del repo, [data-theme="${kit}"]). Solo afecta a este preview/export. */`,
    `html:root {\n${block(t.light)}\n}`,
    `html.dark:root {\n${block(dark)}\n}`,
    `body {\n  background: var(--background);\n  color: var(--foreground);\n}`,
    '',
  ].join('\n\n')
}

// ───────────────────────── reescritura ─────────────────────────
const IMPORT_RE = /(from\s+|import\s+|import\()(['"])([^'"]+)\2/g
const IMG_RE = /(['"`])(\/[\w./@-]+\.(?:png|jpe?g|webp|gif|svg|avif|mp4|webm))\1/g

type Vendor = { repoPath: string; fname: string }

/** Reescribe un archivo; devuelve el código y los archivos que hay que copiar al item. */
async function rewrite(code: string, ctx: { kit: Kit | null; vendors: Map<string, Vendor>; selfPath: string }): Promise<string> {
  code = code.replace(IMG_RE, (m, q: string, p: string) => {
    if (!ALL.has(`public${p}`)) return m
    return `${q}${RAW}/public${p}${q}`
  })
  const out: string[] = []
  let last = 0
  for (const m of code.matchAll(IMPORT_RE)) {
    const [whole, pre, q, spec] = m as unknown as [string, string, string, string]
    let next = whole
    let mm: RegExpMatchArray | null
    if (spec === '@/registry/core/lib/utils' || spec === '@/lib/utils') next = `${pre}${q}@reg/lib/utils${q}`
    else if ((mm = spec.match(/^@\/registry\/core\/ui\/motion-primitives\/([\w-]+)$/))) next = `${pre}${q}@reg/motion-primitives/${mm[1]}/${mm[1]}${q}`
    else if ((mm = spec.match(/^@\/registry\/core\/ui\/magicui\/([\w-]+)$/))) next = `${pre}${q}@reg/magicui/${mm[1]}/${mm[1]}${q}`
    else if ((mm = spec.match(/^@\/registry\/core\/ui\/svgs\/([\w-]+)$/))) next = `${pre}${q}@reg/${LIB}/brand-logos/${mm[1]}${q}`
    else if ((mm = spec.match(/^@\/registry\/bases\/radix\/(\w+)\/ui\/([\w-]+)$/))) next = `${pre}${q}@reg/${LIB}/${mm[1]}-${mm[2]}/${mm[2]}${q}`
    else if (spec.startsWith('@/registry/') || spec.startsWith('.')) {
      const repoPath = spec.startsWith('.') ? resolveRepo(posix.join(posix.dirname(ctx.selfPath), spec)) : resolveRepo(spec)
      if (!repoPath) throw new Error(`import sin resolver ${spec} en ${ctx.selfPath}`)
      let v = ctx.vendors.get(repoPath)
      if (!v) {
        const ext = repoPath.match(/\.\w+$/)![0]
        let base = posix.basename(repoPath).replace(/\.\w+$/, '')
        if (base === 'index') base = posix.basename(posix.dirname(repoPath))
        const taken = new Set([...ctx.vendors.values()].map((x) => x.fname.replace(/\.\w+$/, '')))
        let name = base
        for (let i = 2; taken.has(name); i++) name = `${base}-${i}`
        v = { repoPath, fname: name + ext }
        ctx.vendors.set(repoPath, v)
      }
      next = `${pre}${q}./${v.fname.replace(/\.\w+$/, '')}${q}`
    }
    out.push(code.slice(last, m.index!), next)
    last = m.index! + whole.length
  }
  out.push(code.slice(last))
  return out.join('')
}

// ───────────────────────── escritura de items ─────────────────────────
type Spec = {
  name: string
  title: string
  description: string
  categories: Category[]
  main: string // ruta repo
  kit: Kit | null
  layout: 'fill' | 'centered' | 'padded'
  height: number
  tags: string[]
  sourceUrl: string
}

const report = { ok: [] as string[], dropped: [] as { name: string; reason: string }[] }

async function writeSpec(s: Spec) {
  const dir = join(LIB_DIR, s.name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const mainBase = posix.basename(s.main).replace(/\.\w+$/, '')
  const mainName = mainBase === 'index' ? s.name : mainBase
  const mainFname = mainName + s.main.match(/\.\w+$/)![0]
  const vendors = new Map<string, Vendor>([[s.main, { repoPath: s.main, fname: mainFname }]])
  const done = new Set<string>()
  // BFS: copia el principal y todo lo que haya que vendorizar
  for (let changed = true; changed; ) {
    changed = false
    for (const v of [...vendors.values()]) {
      if (done.has(v.repoPath)) continue
      done.add(v.repoPath)
      changed = true
      const code = await rewrite(await src(v.repoPath), { kit: s.kit, vendors, selfPath: v.repoPath })
      writeFileSync(join(dir, v.fname), code)
    }
  }
  if (s.kit) writeFileSync(join(dir, 'styles.css'), themeCss(s.kit))
  // UI del kit: export principal + props + demo propios (los archivos solo tienen exports nombrados)
  const ui = s.kit && s.tags.includes('ui') ? uiExtras(s.kit, s.name.slice(s.kit.length + 1)) : null
  if (ui) writeFileSync(join(dir, 'demo.tsx'), ui.demo)
  const item: ItemInput = {
    name: s.name,
    title: s.title,
    description: s.description,
    library: LIB,
    categories: s.categories,
    tags: s.tags,
    platforms: ['web'],
    runtime: 'react',
    exportName: ui?.exportName ?? 'default',
    files: [mainFname],
    ...(ui ? { demo: 'demo.tsx' } : {}),
    ...(s.kit ? { css: 'styles.css' } : {}),
    dependencies: [],
    registryDependencies: [],
    props: ui?.props ?? {},
    defaultProps: {},
    preview: { height: s.height, layout: s.layout, theme: s.kit ? THEMES[s.kit].theme : 'both' },
    source: {
      url: s.sourceUrl,
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      licenseKind: 'permissive',
      author: 'Méschac Irung (Tailark)',
    },
    status: 'untested',
    addedAt: TODAY,
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  const r = await postProcessItem(dir)
  if (!r.ok) {
    rmSync(dir, { recursive: true, force: true })
    report.dropped.push({ name: s.name, reason: r.reason })
    console.warn(`  ✗ ${s.name}: ${r.reason}`)
    return
  }
  report.ok.push(s.name)
  console.log(`  ✓ ${s.name}`)
}

// ───────────────────────── descubrimiento ─────────────────────────
const CAT: Record<string, Category[]> = {
  'call-to-action': ['cta'],
  comparator: ['pricing', 'table'],
  contact: ['form'],
  content: ['feature', 'layout'],
  faqs: ['faq'],
  features: ['feature'],
  footer: ['footer'],
  'forgot-password': ['auth', 'form'],
  'hero-section': ['hero'],
  integrations: ['feature'],
  login: ['auth', 'form'],
  'logo-cloud': ['media'],
  pricing: ['pricing'],
  'sign-up': ['auth', 'form'],
  stats: ['feature'],
  team: ['card'],
  testimonials: ['testimonial'],
}
const CAT_ES: Record<string, string> = {
  'call-to-action': 'Llamada a la acción',
  comparator: 'Comparador de planes',
  contact: 'Contacto',
  content: 'Contenido',
  faqs: 'Preguntas frecuentes',
  features: 'Características',
  footer: 'Pie de página',
  'forgot-password': 'Recuperar contraseña',
  'hero-section': 'Hero',
  integrations: 'Integraciones',
  login: 'Inicio de sesión',
  'logo-cloud': 'Nube de logos',
  pricing: 'Precios',
  'sign-up': 'Registro',
  stats: 'Estadísticas',
  team: 'Equipo',
  testimonials: 'Testimonios',
  landing: 'Landing page',
}
const UI_CAT: Record<string, Category[]> = {
  accordion: ['faq', 'list'], avatar: ['avatar'], button: ['button'], card: ['card'], chart: ['chart'], input: ['input'],
  kdb: ['badge'], label: ['form'], logo: ['icon'], select: ['input'], textarea: ['input'], field: ['form'],
  'hover-card': ['dialog'], separator: ['layout'], 'toggle-group': ['toggle'], toggle: ['toggle'],
}
const FILL_HEIGHT: Record<string, number> = { 'hero-section': 760, landing: 900, footer: 420, 'call-to-action': 420, 'logo-cloud': 260 }
const MAIN_FOR_DIR = ['hero-section', 'features', 'footer', 'landing-page']

const specs: Spec[] = []
const kitTitle = (k: Kit) => titleize(k)

for (const kit of KITS) {
  if (KIT_FILTER && KIT_FILTER !== kit) continue
  const base = `registry/bases/radix/${kit}`
  // UI del kit
  for (const p of ALL) {
    const m = p.match(new RegExp(`^${base}/ui/([\\w-]+)\\.tsx$`))
    if (!m) continue
    const ui = m[1]!
    specs.push({
      name: `${kit}-${ui}`,
      title: `${titleize(ui === 'kdb' ? 'kbd' : ui)} (${kitTitle(kit)})`,
      description: `Componente base "${ui}" con el estilo del kit ${kitTitle(kit)} de Tailark; lo usan sus bloques.`,
      categories: UI_CAT[ui] ?? ['misc'],
      main: p,
      kit,
      layout: 'centered',
      height: 240,
      tags: ['tailark', kit, 'ui'],
      sourceUrl: 'https://tailark.com',
    })
  }
  // bloques: blocks/<cat>/<variant>.tsx o blocks/<cat>/<variant>/<main>.tsx
  const seen = new Set<string>()
  for (const p of [...ALL].sort()) {
    const m = p.match(new RegExp(`^${base}/(blocks|pages)/([\\w-]+)/(\\w+)(?:\\.tsx|/(.+)\\.tsx)$`))
    if (!m) continue
    const [, kind, cat, variant, inner] = m as unknown as [string, string, string, string, string | undefined]
    const key = `${kind}/${cat}/${variant}`
    if (seen.has(key)) continue
    let main = p
    if (inner !== undefined) {
      const dirFiles = [...ALL].filter((f) => f.startsWith(`${base}/${key}/`) && f.endsWith('.tsx'))
      const pick = MAIN_FOR_DIR.map((n) => dirFiles.find((f) => f === `${base}/${key}/${n}.tsx`)).find(Boolean) ?? dirFiles.find((f) => posix.basename(f) === `${cat}.tsx`)
      if (!pick) {
        console.warn(`  ? sin archivo principal en ${key}: ${dirFiles.map((f) => posix.basename(f)).join(', ')}`)
        seen.add(key)
        continue
      }
      main = pick
    }
    seen.add(key)
    const n = NUM[variant] ?? variant
    const isPage = kind === 'pages'
    const name = `${kit}-${cat}-${n}`
    const es = CAT_ES[cat] ?? titleize(cat)
    specs.push({
      name,
      title: `${es} ${n} (${kitTitle(kit)})`,
      description: isPage
        ? `Landing page completa ${n} del kit ${kitTitle(kit)} de Tailark (cabecera, hero, secciones y pie).`
        : `Bloque "${titleize(cat)} ${n}" del kit ${kitTitle(kit)} de Tailark: sección de marketing lista para usar con shadcn/ui y Tailwind.`,
      categories: isPage ? ['layout', 'hero'] : (CAT[cat] ?? ['layout']),
      main,
      kit,
      layout: 'fill',
      height: FILL_HEIGHT[cat] ?? 640,
      tags: ['tailark', kit, isPage ? 'page' : 'block', cat],
      sourceUrl: isPage ? 'https://tailark.com' : `https://tailark.com/${kit}/${cat}`,
    })
  }
}

// ───────────────────────── brand-logos ─────────────────────────
async function writeBrandLogos() {
  const name = 'brand-logos'
  const dir = join(LIB_DIR, name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const svgs = [...ALL].filter((p) => /^registry\/core\/ui\/svgs\/[\w-]+\.tsx$/.test(p)).sort()
  const exportsBy: { file: string; names: string[] }[] = []
  for (const p of svgs) {
    const code = await rewrite(await src(p), { kit: null, vendors: new Map(), selfPath: p })
    const file = posix.basename(p, '.tsx')
    writeFileSync(join(dir, `${file}.tsx`), code)
    const names = [...code.matchAll(/export\s+(?:const|function)\s+([A-Z]\w*)/g)].map((m) => m[1]!)
    exportsBy.push({ file, names })
  }
  const imports = exportsBy.map((e) => `import { ${e.names.join(', ')} } from './${e.file}'`).join('\n')
  const entries = exportsBy.flatMap((e) => e.names.map((n) => `  { name: '${n}', C: ${n} },`)).join('\n')
  writeFileSync(
    join(dir, 'brand-logos.tsx'),
    `/* Galería de los logos SVG de marcas incluidos en Tailark (registry/core/ui/svgs). Cada logo es un componente
   que acepta props de <svg> (width, height, className). Los bloques los importan desde aquí. */
import type { ComponentType, SVGProps } from 'react'
import { cn } from '@reg/lib/utils'
${imports}

const LOGOS: { name: string; C: ComponentType<SVGProps<SVGSVGElement>> }[] = [
${entries}
]

export type BrandLogosProps = {
  /** Alto de cada logo en píxeles */
  size?: number
  /** Muestra el nombre del componente bajo cada logo */
  showNames?: boolean
  className?: string
}

export function BrandLogos({ size = 28, showNames = true, className }: BrandLogosProps) {
  return (
    <div className={cn('grid w-full max-w-3xl grid-cols-3 gap-3 sm:grid-cols-5', className)}>
      {LOGOS.map(({ name, C }) => (
        <div key={name} className="flex flex-col items-center justify-center gap-2 rounded-lg border bg-card p-4 text-card-foreground">
          <C height={size} width={size * 3} className="max-w-full" />
          {showNames && <span className="text-[10px] text-muted-foreground">{name}</span>}
        </div>
      ))}
    </div>
  )
}
`,
  )
  const item: ItemInput = {
    name,
    title: 'Logos de marcas',
    description: 'Colección de logos SVG de marcas (Vercel, Supabase, Spotify, OpenAI, Claude…) que usan los bloques de Tailark; cada uno es un componente React importable por separado.',
    library: LIB,
    categories: ['icon', 'media'],
    tags: ['tailark', 'svg', 'logos'],
    platforms: ['web'],
    runtime: 'react',
    exportName: 'BrandLogos',
    files: ['brand-logos.tsx'],
    dependencies: [],
    registryDependencies: [],
    props: {
      size: { type: 'number', label: 'Tamaño', default: 28, min: 12, max: 64, step: 2 },
      showNames: { type: 'boolean', label: 'Mostrar nombres', default: true },
    },
    defaultProps: {},
    preview: { height: 560, layout: 'padded', theme: 'both' },
    source: { url: 'https://tailark.com', repo: `https://github.com/${REPO}`, license: 'MIT', licenseKind: 'permissive', author: 'Méschac Irung (Tailark)' },
    status: 'untested',
    addedAt: TODAY,
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  const r = await postProcessItem(dir)
  if (!r.ok) throw new Error(`brand-logos: ${r.reason}`)
  report.ok.push(name)
  console.log(`  ✓ ${name}`)
}

// ───────────────────────── main ─────────────────────────
mkdirSync(LIB_DIR, { recursive: true })
writeFileSync(
  join(LIB_DIR, 'library.json'),
  JSON.stringify(
    {
      library: LIB,
      title: 'Tailark',
      url: 'https://tailark.com',
      repo: `https://github.com/${REPO}`,
      license: 'MIT',
      licenseKind: 'permissive',
      notes: 'Bloques de marketing open source para shadcn/ui (Méschac Irung). Kits Dusk (oscuro), Mist (claro índigo) y Veil (cálido), base Radix. Solo el registry público MIT; Tailark Pro no se incluye.',
    },
    null,
    2,
  ) + '\n',
)
writeFileSync(join(LIB_DIR, 'LICENSE'), await src('LICENCE.md'))

if (!ONLY || ONLY.has('brand-logos')) await writeBrandLogos()
const todo = specs.filter((s) => !ONLY || ONLY.has(s.name))
// UI primero (los bloques dependen de ella)
todo.sort((a, b) => Number(b.tags.includes('ui')) - Number(a.tags.includes('ui')))
for (let i = 0; i < todo.length; i += 6) await Promise.all(todo.slice(i, i + 6).map((s) => writeSpec(s).catch((e) => report.dropped.push({ name: s.name, reason: String(e) }))))

finalizeLibrary(LIB, (name, reason) => {
  report.ok = report.ok.filter((n) => n !== name)
  report.dropped.push({ name, reason })
  console.warn(`  ✗ ${name}: ${reason}`)
})
writeFileSync(join(dirname(new URL(import.meta.url).pathname), 'report-tailark.json'), JSON.stringify(report, null, 2) + '\n')
console.log(`\ntailark: ${report.ok.length} ok, ${report.dropped.length} descartados`)
for (const d of report.dropped) console.log(`  - ${d.name}: ${d.reason}`)
void readdirSync
