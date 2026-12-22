/**
 * Importer de UI Layouts (https://www.ui-layouts.com, MIT, github.com/ui-layouts/uilayouts).
 *
 *   tsx scripts/importers/ui-layouts.ts            # importa lo que falte
 *   tsx scripts/importers/ui-layouts.ts --force    # reimporta (pisa item.json)
 *   tsx scripts/importers/ui-layouts.ts --only a,b
 *
 * Fuente: el registry shadcn público (https://ui-layouts.com/r/registry.json → /r/<name>.json).
 * Particularidades que se normalizan aquí:
 *  - "@repo/shadcn" y "@/components/website/ui/<x>" son copias de shadcn → @reg/shadcn/<x>/<x>.
 *  - "@/components/ui/<x>", "@/hooks/<x>", "@/components/<x>" son piezas propias de UI Layouts: se
 *    vendorizan como archivos locales del item (desde otros items del registry o el repo en GitHub).
 *  - "@/components/website/constant" (datos de ejemplo) → constant.tsx local solo con los exports usados.
 *  - Las animaciones que el sitio define en su globals.css (background-shine, marquee, …) → theme.css.
 *  - Items cuyo primer archivo es una pieza base (accordion, globe…) usan como demo un ejemplo que la importa.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR, detectExportName, detectProps, fetchJson } from './shadcn-registry'
import { finalizeLibrary, guessCategories, kebab, postProcessItem, titleCase } from './more-libs-common'
import { applyOverrides } from './ui-layouts.overrides'

const LIB = 'ui-layouts'
const BASE = 'https://www.ui-layouts.com'
const RAW = 'https://raw.githubusercontent.com/ui-layouts/uilayouts/main'
const LICENSE = { license: 'MIT', licenseKind: 'permissive' as const, repo: 'https://github.com/ui-layouts/uilayouts', author: 'UI Layouts (naymurdev)' }

type RegFile = { path: string; content?: string }
type RegItem = { name: string; type: string; title?: string; description?: string; dependencies?: string[]; files?: RegFile[] }

/** carpeta del archivo principal → categorías */
const DIR_CATS: Record<string, Category[]> = {
  accordion: ['faq', 'list'],
  'animated-beam': ['effect', 'feature'],
  'bg-blocks': ['background'],
  blurvignette: ['effect', 'media'],
  button: ['button'],
  card: ['card'],
  carousel: ['carousel'],
  framer: ['carousel'],
  'clip-path': ['effect', 'media'],
  code: ['misc'],
  'code-components': ['misc'],
  countdown: ['text-animation'],
  drag: ['effect'],
  drawer: ['dialog'],
  footers: ['footer'],
  form: ['form', 'input'],
  'datetime-picker': ['input'],
  'file-upload': ['input'],
  password: ['input', 'form'],
  slider: ['input'],
  'tags-input': ['input'],
  grid: ['layout', 'media'],
  globe: ['3d', 'card'],
  'image-reveal': ['media', 'effect'],
  'linear-modal': ['dialog'],
  'liquid-glass': ['effect', 'card'],
  'liquid-gradient': ['background'],
  mac: ['navigation'],
  marquee: ['carousel', 'scroll'],
  modal: ['dialog'],
  'gallery-modal': ['dialog', 'media'],
  'motion-number': ['text-animation'],
  mousetrail: ['cursor', 'media'],
  'noise-effect': ['background', 'effect'],
  'scroll-animation': ['scroll'],
  'spotlight-cards': ['card', 'effect'],
  tabs: ['tabs'],
  'text-animation': ['text-animation'],
  'text-marque': ['text-animation', 'scroll'],
  'text-randomized': ['text-animation'],
  'timeline-animation': ['scroll', 'list'],
  'about-section': ['feature', 'layout'],
  'experience-section': ['feature', 'list'],
  'faq-section': ['faq'],
  'feature-section': ['feature'],
  'footer-section': ['footer'],
  'hero-section': ['hero'],
  'pricing-section': ['pricing'],
  'stats-section': ['dashboard', 'feature'],
  'advanced-stats': ['dashboard', 'chart'],
  'team-section': ['feature', 'avatar'],
  'testimonial-section': ['testimonial'],
}

/** nombres exportados por "@repo/shadcn" → componente shadcn */
const SHADCN_EXPORTS: [RegExp, string][] = [
  [/^Button/, 'button'],
  [/^Card/, 'card'],
  [/^Badge/, 'badge'],
  [/^Input/, 'input'],
  [/^Label/, 'label'],
  [/^Textarea/, 'textarea'],
  [/^Separator/, 'separator'],
  [/^Avatar/, 'avatar'],
  [/^Accordion/, 'accordion'],
  [/^Tabs/, 'tabs'],
  [/^Switch/, 'switch'],
  [/^Checkbox/, 'checkbox'],
  [/^Dialog/, 'dialog'],
  [/^Popover/, 'popover'],
  [/^Tooltip/, 'tooltip'],
  [/^Select/, 'select'],
  [/^ScrollArea|^ScrollBar/, 'scroll-area'],
  [/^Progress/, 'progress'],
  [/^Slider/, 'slider'],
  [/^HoverCard/, 'hover-card'],
  [/^DropdownMenu/, 'dropdown-menu'],
  [/^Sheet/, 'sheet'],
  [/^Drawer/, 'drawer'],
  [/^Command/, 'command'],
  [/^Calendar/, 'calendar'],
  [/^buttonVariants/, 'button'],
  [/^badgeVariants/, 'badge'],
]

// animaciones/utilidades que UI Layouts define globalmente en apps/ui-layout/app/globals.css
const THEME_PARTS: Record<string, string> = {
  'background-shine': `@theme inline {\n  --animate-background-shine: background-shine 2s linear infinite;\n  @keyframes background-shine {\n    from { background-position: 0 0; }\n    to { background-position: -200% 0; }\n  }\n}`,
  border: `@property --border-angle {\n  syntax: '<angle>';\n  inherits: true;\n  initial-value: 0deg;\n}\n@theme inline {\n  --animate-border: border 4s linear infinite;\n  @keyframes border {\n    to { --border-angle: 360deg; }\n  }\n}`,
  'infinite-scroll': `@theme inline {\n  --animate-infinite-scroll: infinite-scroll 25s linear infinite;\n  @keyframes infinite-scroll {\n    from { transform: translateX(0); }\n    to { transform: translateX(-100%); }\n  }\n}`,
  marquee: `@theme inline {\n  --animate-marquee: marquee var(--duration) linear infinite;\n  --animate-marquee-vertical: marquee-vertical var(--duration) linear infinite;\n  --animate-marquee-reverse: marquee-reverse var(--duration) linear infinite;\n  --animate-marquee-vertical-reverse: marquee-vertical-reverse var(--duration) linear infinite;\n  @keyframes marquee {\n    from { transform: translateX(0); }\n    to { transform: translateX(calc(-100% - var(--gap))); }\n  }\n  @keyframes marquee-vertical {\n    from { transform: translateY(0); }\n    to { transform: translateY(calc(-100% - var(--gap))); }\n  }\n  @keyframes marquee-reverse {\n    from { transform: translateX(calc(-100% - var(--gap))); }\n    to { transform: translateX(0); }\n  }\n  @keyframes marquee-vertical-reverse {\n    from { transform: translateY(calc(-100% - var(--gap))); }\n    to { transform: translateY(0); }\n  }\n}`,
  'moving-banner': `@keyframes moving-banner {\n  from { background-position: 0 0; }\n  to { background-position: 200% 0; }\n}`,
  'blur-vignette': `@utility blur-vignette {\n  --radius: 24px;\n  --inset: 20px;\n  --transition-length: 44px;\n  --blur: 15px;\n  position: absolute;\n  inset: 0;\n  -webkit-backdrop-filter: blur(var(--blur));\n  backdrop-filter: blur(var(--blur));\n  --r: max(var(--transition-length), calc(var(--radius) - var(--inset)));\n  --corner-size: calc(var(--r) + var(--inset)) calc(var(--r) + var(--inset));\n  --corner-gradient: transparent 0px, transparent calc(var(--r) - var(--transition-length)), black var(--r);\n  --fill-gradient: black, black var(--inset), transparent calc(var(--inset) + var(--transition-length)), transparent calc(100% - var(--transition-length) - var(--inset)), black calc(100% - var(--inset));\n  --fill-narrow-size: calc(100% - (var(--inset) + var(--r)) * 2);\n  --fill-farther-position: calc(var(--inset) + var(--r));\n  -webkit-mask-image: linear-gradient(to right, var(--fill-gradient)), linear-gradient(to bottom, var(--fill-gradient)), radial-gradient(at bottom right, var(--corner-gradient)), radial-gradient(at bottom left, var(--corner-gradient)), radial-gradient(at top left, var(--corner-gradient)), radial-gradient(at top right, var(--corner-gradient));\n  mask-image: linear-gradient(to right, var(--fill-gradient)), linear-gradient(to bottom, var(--fill-gradient)), radial-gradient(at bottom right, var(--corner-gradient)), radial-gradient(at bottom left, var(--corner-gradient)), radial-gradient(at top left, var(--corner-gradient)), radial-gradient(at top right, var(--corner-gradient));\n  -webkit-mask-size: 100% var(--fill-narrow-size), var(--fill-narrow-size) 100%, var(--corner-size), var(--corner-size), var(--corner-size), var(--corner-size);\n  mask-size: 100% var(--fill-narrow-size), var(--fill-narrow-size) 100%, var(--corner-size), var(--corner-size), var(--corner-size), var(--corner-size);\n  -webkit-mask-position: 0 var(--fill-farther-position), var(--fill-farther-position) 0, 0 0, 100% 0, 100% 100%, 0 100%;\n  mask-position: 0 var(--fill-farther-position), var(--fill-farther-position) 0, 0 0, 100% 0, 100% 100%, 0 100%;\n  -webkit-mask-repeat: no-repeat;\n  mask-repeat: no-repeat;\n}`,
}
const THEME_TRIGGERS: [RegExp, string][] = [
  [/animate-background-shine/, 'background-shine'],
  [/animate-border\b/, 'border'],
  [/animate-infinite-scroll/, 'infinite-scroll'],
  [/animate-marquee/, 'marquee'],
  [/moving-banner/, 'moving-banner'],
  [/\bblur-vignette\b/, 'blur-vignette'],
]

const fetchText = async (url: string): Promise<string | null> => {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'puzel-registry-importer' } })
    return r.ok ? await r.text() : null
  } catch {
    return null
  }
}

/** basename (sin ext) → contenido, a partir de todos los items del registry */
const sharedFiles = new Map<string, { file: string; content: string }>()
const rawCache = new Map<string, Promise<string | null>>()
let constantSrc: Promise<string | null> | null = null

async function findShared(spec: string): Promise<{ file: string; content: string } | null> {
  const base = basename(spec)
  if (sharedFiles.has(base)) return sharedFiles.get(base)!
  const candidates = spec.startsWith('@/hooks/')
    ? [`apps/ui-layout/hooks/${base}.tsx`, `apps/ui-layout/hooks/${base}.ts`]
    : spec.startsWith('@/components/ui/')
      ? [`apps/ui-layout/components/ui/${base}.tsx`]
      : [`apps/ui-layout/components/${base}.tsx`, `apps/ui-layout/components/ui/${base}.tsx`]
  for (const c of candidates) {
    if (!rawCache.has(c)) rawCache.set(c, fetchText(`${RAW}/${c}`))
    const content = await rawCache.get(c)!
    if (content) {
      const v = { file: basename(c), content }
      sharedFiles.set(base, v)
      return v
    }
  }
  return null
}

/** extrae `export const NAME = …` con balanceo de llaves/corchetes */
function extractExport(src: string, name: string): string | null {
  const m = new RegExp(`export\\s+const\\s+${name}\\b[^=]*=\\s*`).exec(src)
  if (!m) return null
  let i = m.index + m[0].length
  const open = src[i]
  if (open !== '[' && open !== '{') return null
  const close = open === '[' ? ']' : '}'
  let depth = 0
  let inStr: string | null = null
  for (; i < src.length; i++) {
    const ch = src[i]!
    if (inStr) {
      if (ch === '\\') i++
      else if (ch === inStr) inStr = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') inStr = ch
    else if (ch === open) depth++
    else if (ch === close && --depth === 0) return src.slice(m.index, i + 1)
  }
  return null
}

type Pending = { file: string; content: string }

/** reescribe imports de un archivo; agrega dependencias locales a `queue`. Devuelve null si hay algo irresoluble. */
async function rewriteFile(content: string, local: Map<string, string>, queue: Pending[], problems: string[]): Promise<string> {
  // "@repo/shadcn" / "@repo/ui/shadcn": partir por componente
  content = content.replace(/import\s*\{([^}]+)\}\s*from\s*['"]@repo\/(?:ui\/)?shadcn['"];?/g, (_m, names: string) => {
    const groups = new Map<string, string[]>()
    for (const raw of names.split(',').map((s) => s.trim()).filter(Boolean)) {
      const id = raw.replace(/^type\s+/, '').split(/\s+as\s+/)[0]!
      const comp = SHADCN_EXPORTS.find(([re]) => re.test(id))?.[1]
      if (!comp) {
        problems.push(`@repo/shadcn: ${id}`)
        continue
      }
      groups.set(comp, [...(groups.get(comp) ?? []), raw])
    }
    return [...groups].map(([c, ns]) => `import { ${ns.join(', ')} } from '@reg/shadcn/${c}/${c}'`).join('\n')
  })

  const specs = [...content.matchAll(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g)].map((m) => m[3]!)
  const map = new Map<string, string>()
  for (const spec of new Set(specs)) {
    if (spec === '@/lib/utils') map.set(spec, '@reg/lib/utils')
    else if (spec.startsWith('@/components/website/ui/')) {
      const n = basename(spec)
      map.set(spec, `@reg/shadcn/${n}/${n}`)
    } else if (spec === '@/components/website/constant') {
      map.set(spec, './constant')
      if (!local.has('constant')) {
        constantSrc ??= fetchText(`${RAW}/apps/ui-layout/components/website/constant.tsx`)
        const src = await constantSrc
        const names = [...content.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]@\/components\/website\/constant['"]/g)]
          .flatMap((m) => m[1]!.split(','))
          .map((s) => s.trim().split(/\s+as\s+/)[0]!)
          .filter(Boolean)
        const blocks = names.map((n) => (src ? extractExport(src, n) : null))
        if (blocks.some((b) => !b || /Icons\.|preview\./.test(b!))) problems.push('constant: export no extraíble')
        else {
          local.set('constant', 'constant')
          queue.push({ file: 'constant.tsx', content: `/* Datos de ejemplo de UI Layouts (apps/ui-layout/components/website/constant.tsx) */\n\n${blocks.join('\n\n')}\n` })
        }
      }
    } else if (/^@\/(components|hooks)\//.test(spec) || /^\.\.?\//.test(spec)) {
      const n = basename(spec).replace(/\.(t|j)sx?$/, '')
      if (local.has(n)) {
        map.set(spec, `./${local.get(n)}`)
        continue
      }
      if (spec.startsWith('.') || spec.startsWith('@/components/website/')) {
        problems.push(spec)
        continue
      }
      const shared = await findShared(spec)
      if (!shared) {
        problems.push(spec)
        continue
      }
      const ln = shared.file.replace(/\.\w+$/, '')
      local.set(n, ln)
      queue.push({ ...shared })
      map.set(spec, `./${ln}`)
    } else if (spec.startsWith('@/') || spec.startsWith('@repo/') || spec.startsWith('~')) problems.push(spec)
  }
  return content.replace(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g, (m, pre: string, q: string, spec: string) =>
    map.has(spec) ? `${pre}${q}${map.get(spec)}${q}` : m,
  )
}

function mainIndex(item: RegItem, files: RegFile[]): number {
  const byName = files.findIndex((f) => kebab(basename(f.path).replace(/\.\w+$/, '')) === kebab(item.name))
  const demoLike = files.findIndex((f) => /registry\/|packages\/blocks\//.test(f.path))
  if (demoLike >= 0) return demoLike
  if (byName >= 0) return byName
  return 0
}

async function importOne(item: RegItem, force: boolean): Promise<{ ok: boolean; reason?: string; missing?: string[] }> {
  const name = kebab(item.name)
  const dir = join(ITEMS_DIR, LIB, name)
  if (existsSync(join(dir, 'item.json')) && !force) return { ok: true }
  // los ejemplos "external" vienen como .txt (código TSX)
  const files = (item.files ?? [])
    .filter((f) => f.content != null && /\.((t|j)sx?|txt)$/.test(f.path))
    .map((f) => ({ ...f, path: f.path.replace(/\.txt$/, '.tsx') }))
  if (!files.length) return { ok: false, reason: 'sin archivos' }
  // copias de shadcn incluidas (website/ui) se reemplazan por @reg/shadcn
  const own = files.filter((f) => !/components\/website\/ui\//.test(f.path))
  if (!own.length) return { ok: false, reason: 'solo copias de shadcn' }
  const mainPath = own[mainIndex(item, own)]!.path
  const local = new Map<string, string>()
  for (const f of own) local.set(basename(f.path).replace(/\.\w+$/, ''), basename(f.path).replace(/\.\w+$/, ''))
  const queue: Pending[] = own.map((f) => ({ file: basename(f.path), content: f.content!.replace(/\r\n/g, '\n') }))
  const problems: string[] = []
  const out = new Map<string, string>()
  while (queue.length) {
    const p = queue.shift()!
    if (out.has(p.file)) continue
    out.set(p.file, await rewriteFile(p.content, local, queue, problems))
  }
  if (problems.length) return { ok: false, reason: `imports no resolubles: ${[...new Set(problems)].join(', ')}` }

  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  for (const [f, c] of out) writeFileSync(join(dir, f), c)
  const mainFile = basename(mainPath)
  const main = out.get(mainFile)!
  const exportName = detectExportName(main, name)

  // theme.css con las animaciones globales usadas
  const allCode = [...out.values()].join('\n')
  const parts = [...new Set(THEME_TRIGGERS.filter(([re]) => re.test(allCode)).map(([, k]) => k))]
  if (parts.length) writeFileSync(join(dir, 'theme.css'), parts.map((k) => THEME_PARTS[k]).join('\n\n') + '\n')

  const segs = mainPath.split('/')
  const dirSeg = segs[segs.length - 2]!
  const isBlock = mainPath.includes('packages/blocks/')
  const cats = DIR_CATS[dirSeg] ?? guessCategories(name, item.description ?? '', dirSeg === 'ui' || dirSeg === 'components' || dirSeg === 'external' ? '' : dirSeg)
  const fill = isBlock || /background|bg-|noise|liquid-gradient|gradient-bg/.test(name) || cats[0] === 'background'

  const it: ItemInput = {
    name,
    title: item.title ?? titleCase(name.replace(/^btn-/, 'button-')),
    description: item.description ?? '',
    library: LIB,
    categories: cats,
    tags: isBlock ? ['block', 'section'] : [],
    platforms: ['web'],
    runtime: 'react',
    exportName,
    files: [mainFile, ...[...out.keys()].filter((f) => f !== mainFile)],
    ...(parts.length ? { tailwindCss: 'theme.css' } : {}),
    dependencies: [],
    registryDependencies: [],
    props: detectProps(main, exportName),
    defaultProps: {},
    preview: isBlock ? { height: 640, layout: 'fill', theme: 'light' } : fill ? { height: 480, layout: 'fill', theme: 'both' } : { height: 380, layout: 'centered', theme: 'both' },
    source: {
      url: `${BASE}/components/${name}`,
      ...LICENSE,
    },
    status: 'untested',
    addedAt: new Date().toISOString().slice(0, 10),
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(it, null, 2) + '\n')
  const r = await postProcessItem(dir)
  if (!r.ok) {
    rmSync(dir, { recursive: true, force: true })
    return { ok: false, reason: r.reason, missing: r.missing }
  }
  return { ok: true }
}

async function main() {
  const args = process.argv.slice(2)
  const force = args.includes('--force')
  const onlyIdx = args.indexOf('--only')
  const only = onlyIdx >= 0 ? new Set(args[onlyIdx + 1]!.split(',')) : null
  const cacheIdx = args.indexOf('--cache')
  const cache = cacheIdx >= 0 ? args[cacheIdx + 1] : null

  const reg = await fetchJson<{ items: RegItem[] }>(`${BASE}/r/registry.json`)
  console.log(`UI Layouts: ${reg.items.length} items en el registry`)
  const load = async (n: string): Promise<RegItem> => {
    if (cache && existsSync(join(cache, `${n}.json`))) return JSON.parse(readFileSync(join(cache, `${n}.json`), 'utf8'))
    return fetchJson<RegItem>(`${BASE}/r/${n}.json`)
  }
  const full: RegItem[] = []
  const q = [...reg.items]
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      for (;;) {
        const i = q.shift()
        if (!i) return
        try {
          full.push({ ...i, ...(await load(i.name)) })
        } catch (e) {
          console.warn(`  ! ${i.name}: ${String(e)}`)
        }
      }
    }),
  )
  for (const it of full)
    for (const f of it.files ?? [])
      if (f.content && /components\/(ui|website\/code-components|external)\/|hooks\//.test(f.path)) {
        const b = basename(f.path).replace(/\.\w+$/, '')
        const file = basename(f.path).replace(/\.txt$/, '.tsx')
        if (!sharedFiles.has(b)) sharedFiles.set(b, { file, content: f.content.replace(/\r\n/g, '\n') })
      }

  const skipped: string[] = []
  const missing = new Set<string>()
  let ok = 0
  const todo = full.filter((i) => !only || only.has(i.name)).sort((a, b) => a.name.localeCompare(b.name))
  for (const it of todo) {
    const r = await importOne(it, force)
    if (r.ok) ok++
    else {
      skipped.push(`${it.name}: ${r.reason}`)
      r.missing?.forEach((m) => missing.add(m))
    }
  }

  // items "base" (solo una pieza de components/ui) → demo tomada de un ejemplo que la usa
  attachBaseDemos(full)
  finalizeLibrary(LIB, (n, why) => skipped.push(`${n}: ${why}`))
  applyOverrides()
  console.log(`${ok} ok · ${skipped.length} omitidos`)
  for (const s of skipped) console.log(`  - ${s}`)
  if (missing.size) console.log(`paquetes faltantes: ${[...missing].join(', ')}`)
}

function attachBaseDemos(full: RegItem[]) {
  for (const it of full) {
    const name = kebab(it.name)
    const dir = join(ITEMS_DIR, LIB, name)
    if (!existsSync(join(dir, 'item.json'))) continue
    const files = it.files ?? []
    if (files.length !== 1 || !/components\/ui\//.test(files[0]!.path)) continue
    const item = JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')) as ItemInput
    if (item.demo) continue
    const base = basename(files[0]!.path)
    // ejemplo importado que incluya esta pieza
    const ex = full.find(
      (o) => o !== it && (o.files ?? []).some((f) => basename(f.path) === base) && existsSync(join(ITEMS_DIR, LIB, kebab(o.name), 'item.json')),
    )
    if (!ex) continue
    const exDir = join(ITEMS_DIR, LIB, kebab(ex.name))
    const exItem = JSON.parse(readFileSync(join(exDir, 'item.json'), 'utf8')) as ItemInput
    const exMain = exItem.files[0]!
    if (exMain === base) continue
    // demo = archivo principal del ejemplo + archivos auxiliares que no existan aquí
    let demo = readFileSync(join(exDir, exMain), 'utf8')
    for (const f of exItem.files.slice(1)) if (!existsSync(join(dir, f))) writeFileSync(join(dir, f), readFileSync(join(exDir, f), 'utf8'))
    if (exItem.tailwindCss && !item.tailwindCss) {
      writeFileSync(join(dir, 'theme.css'), readFileSync(join(exDir, exItem.tailwindCss), 'utf8'))
      item.tailwindCss = 'theme.css'
    }
    if (!/export\s+default/.test(demo)) demo += `\n\nexport default ${exItem.exportName}\n`
    writeFileSync(join(dir, 'demo.tsx'), demo)
    item.demo = 'demo.tsx'
    item.files = [...new Set([...item.files, ...exItem.files.slice(1).filter((f) => f !== base)])]
    item.preview = exItem.preview
    writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
