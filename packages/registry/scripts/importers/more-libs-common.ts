/**
 * Utilidades compartidas por los importers de Kokonut UI, Animata, UI Layouts y Tremor.
 *
 * - postProcessItem(): deja cada carpeta de item autocontenida y válida para el registry:
 *     · imports a archivos que viven en la misma carpeta → relativos ("./x")
 *     · next/image, next/link, next/navigation → shims locales sin dependencias de Next
 *     · `export default X` → agrega export nombrado y ajusta `exportName`
 *     · imports @reg/shadcn/<x>/<x> faltantes → importa el componente base de shadcn (sin pisar)
 *     · paquetes npm no instalados en @puzel/registry → el item se elimina y se reporta
 * - guessCategories(): nombre/descripción → categorías del enum CATEGORIES.
 */
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR, importRegistryItem } from './shadcn-registry'

const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8')) as {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}
export const INSTALLED = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])

export const pkgRoot = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)
export const kebab = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
export const titleCase = (s: string) =>
  kebab(s)
    .split('-')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ')

const CODE_RE = /\.(t|j)sx?$/
const IMPORT_RE = /(from\s+|import\s+|import\()(['"])([^'"]+)\2/g

export function readItem(dir: string): ItemInput {
  return JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')) as ItemInput
}
export function writeItem(dir: string, item: ItemInput) {
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
}

/** archivos de código locales de una carpeta → nombre sin extensión (tal cual y en kebab) */
function localModules(dir: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const f of readdirSync(dir)) {
    if (!CODE_RE.test(f)) continue
    const base = f.replace(/\.\w+$/, '')
    m.set(base, base)
    m.set(kebab(base), base)
  }
  return m
}

const NEXT_IMAGE_SHIM = `/* Shim de next/image para el registry (sin Next.js): <img> nativo, ignora props propias de Next. */
import type { ImgHTMLAttributes } from 'react'

export type StaticImageData = { src: string; height: number; width: number; blurDataURL?: string }
export type StaticImport = StaticImageData | { default: StaticImageData }
type Src = string | StaticImageData | { src: string }
export type NextImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: Src
  fill?: boolean
  priority?: boolean
  quality?: number
  placeholder?: string
  blurDataURL?: string
  unoptimized?: boolean
  loader?: unknown
}

export default function Image({ src, fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...rest }: NextImageProps) {
  void quality, void placeholder, void blurDataURL, void unoptimized, void loader
  const url = typeof src === 'string' ? src : src.src
  return (
    <img
      src={url}
      loading={priority ? 'eager' : 'lazy'}
      style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style}
      {...rest}
    />
  )
}
`
const NEXT_LINK_SHIM = `/* Shim de next/link para el registry (sin Next.js): <a> nativo. */
import type { AnchorHTMLAttributes } from 'react'

export type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string }
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
  shallow?: boolean
  passHref?: boolean
  legacyBehavior?: boolean
}

export default function Link({ href, prefetch, replace, scroll, shallow, passHref, legacyBehavior, ...rest }: NextLinkProps) {
  void prefetch, void replace, void scroll, void shallow, void passHref, void legacyBehavior
  return <a href={typeof href === 'string' ? href : (href.pathname ?? '#')} {...rest} />
}
`
const NEXT_NAV_SHIM = `/* Shim de next/navigation para el registry (sin Next.js). */
export function usePathname() {
  return typeof window === 'undefined' ? '/' : window.location.pathname
}
export function useSearchParams() {
  return new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
}
export function useRouter() {
  return { push: (_: string) => {}, replace: (_: string) => {}, back: () => {}, forward: () => {}, refresh: () => {}, prefetch: (_: string) => {} }
}
export function useParams() {
  return {} as Record<string, string>
}
`
const NEXT_DYNAMIC_SHIM = `/* Shim de next/dynamic para el registry (sin Next.js): React.lazy + Suspense. */
import { Suspense, lazy, type ComponentType } from 'react'

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>

export default function dynamic<P extends object>(loader: Loader<P>, opts?: { ssr?: boolean; loading?: ComponentType }) {
  const Lazy = lazy(async () => {
    const m = await loader()
    return 'default' in m ? m : { default: m }
  })
  const Fallback = opts?.loading
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={Fallback ? <Fallback /> : null}>
        <Lazy {...(props as P & JSX.IntrinsicAttributes)} />
      </Suspense>
    )
  }
}
`
const SHIMS: Record<string, { file: string; content: string }> = {
  'next/image': { file: 'next-image.tsx', content: NEXT_IMAGE_SHIM },
  'next/dist/shared/lib/get-img-props': { file: 'next-image.tsx', content: NEXT_IMAGE_SHIM },
  'next/dynamic': { file: 'next-dynamic.tsx', content: NEXT_DYNAMIC_SHIM },
  'next/link': { file: 'next-link.tsx', content: NEXT_LINK_SHIM },
  'next/navigation': { file: 'next-navigation.ts', content: NEXT_NAV_SHIM },
}

const shadcnTried = new Map<string, boolean>()
/** importa items/shadcn/<x> (new-york-v4) y sus dependencias si no existen. No pisa nada. */
export async function ensureShadcn(name: string): Promise<boolean> {
  if (existsSync(join(ITEMS_DIR, 'shadcn', name, 'item.json'))) return true
  if (shadcnTried.has(name)) return shadcnTried.get(name)!
  // PUZEL_NO_SHADCN_WRITE=1: no importar bases nuevas en items/shadcn (agentes en paralelo que no son dueños de esa carpeta)
  if (process.env.PUZEL_NO_SHADCN_WRITE || process.env.TGH_NO_SHADCN_WRITE) return false
  shadcnTried.set(name, false)
  try {
    const url = `https://ui.shadcn.com/r/styles/new-york-v4/${name}.json`
    await importRegistryItem({
      library: 'shadcn',
      url,
      categories: guessCategories(name),
      sourceUrl: `https://ui.shadcn.com/docs/components/${name}`,
      license: { license: 'MIT', licenseKind: 'permissive', repo: 'https://github.com/shadcn-ui/ui', author: 'shadcn' },
    })
    const dir = join(ITEMS_DIR, 'shadcn', name)
    // dependencias transitivas @reg/shadcn/*
    for (const f of readdirSync(dir).filter((f) => CODE_RE.test(f)))
      for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/@reg\/shadcn\/([a-z0-9-]+)\//g)) await ensureShadcn(m[1]!)
    console.log(`  + shadcn/${name} (base requerida)`)
    shadcnTried.set(name, true)
    return true
  } catch (e) {
    console.warn(`  ! no se pudo importar shadcn/${name}: ${String(e)}`)
    return false
  }
}

const pascalCase = (s: string) => kebab(s).split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')

/**
 * Reescribe paquetes no instalados por equivalentes instalados:
 *  - @radix-ui/react-<x>  → paquete unificado "radix-ui" ({ <X> as Alias })
 *  - embla-carousel (solo tipos) → tipos derivados de embla-carousel-react
 *  - @motionone/utils { wrap } → función local
 */
export function rewriteKnownPackages(code: string): string {
  code = code.replace(/import\s+\*\s+as\s+(\w+)\s+from\s+['"]@radix-ui\/react-([a-z-]+)['"];?/g, (_m, alias: string, pkg: string) => `import { ${pascalCase(pkg)} as ${alias} } from 'radix-ui'`)
  code = code.replace(/import\s*(type\s+)?\{([^}]+)\}\s*from\s+['"]@radix-ui\/react-([a-z-]+)['"];?/g, (_m, isType: string | undefined, names: string, pkg: string) => {
    const ns = `__Radix${pascalCase(pkg)}`
    const list = names.split(',').map((x) => x.trim()).filter(Boolean)
    const values = list.filter((x) => !x.startsWith('type '))
    const types = list.filter((x) => x.startsWith('type ')).map((x) => x.slice(5))
    const out = [`import { ${pascalCase(pkg)} as ${ns} } from 'radix-ui'`]
    if (isType) types.push(...values.splice(0))
    for (const v of values) {
      const [orig, as] = v.split(/\s+as\s+/)
      out.push(`const ${as ?? orig} = ${ns}.${orig}`)
    }
    for (const t of types) {
      const [orig, as] = t.split(/\s+as\s+/)
      out.push(`type ${as ?? orig} = ${ns}.${orig}`)
    }
    return out.join('\n')
  })
  if (/from\s+['"]embla-carousel['"]/.test(code)) {
    code = code.replace(/import\s+type\s*\{([^}]+)\}\s*from\s+['"]embla-carousel['"];?/g, (_m, names: string) => {
      const want = new Set(names.split(',').map((x) => x.trim()).filter(Boolean))
      const lines = [`import type { UseEmblaCarouselType } from 'embla-carousel-react'`]
      lines.push(`type EmblaCarouselType = NonNullable<UseEmblaCarouselType[1]>`)
      if (want.has('EmblaOptionsType')) lines.push(`type EmblaOptionsType = Parameters<EmblaCarouselType['reInit']>[0]`)
      if (want.has('EmblaEventType')) lines.push(`type EmblaEventType = Parameters<EmblaCarouselType['on']>[0]`)
      if (want.has('EmblaPluginType')) lines.push(`type EmblaPluginType = NonNullable<Parameters<EmblaCarouselType['reInit']>[1]>[number]`)
      return lines.join('\n')
    })
  }
  code = code.replace(/import\s*\{\s*wrap\s*\}\s*from\s+['"]@motionone\/utils['"];?/g, `const wrap = (min: number, max: number, v: number) => {\n  const r = max - min\n  return ((((v - min) % r) + r) % r) + min\n}`)
  return code
}

export type PostResult = { ok: true } | { ok: false; reason: string; missing?: string[] }

/** Normaliza una carpeta de item ya escrita. Devuelve ok:false si hay que descartarla. */
export async function postProcessItem(dir: string, opts: { extraRewrite?: (code: string, file: string) => string } = {}): Promise<PostResult> {
  const item = readItem(dir)
  const files = readdirSync(dir).filter((f) => CODE_RE.test(f))
  const missingPkgs = new Set<string>()
  const missingReg = new Set<string>()
  const regDeps = new Set(item.registryDependencies ?? [])

  // 1) shims + imports relativos
  for (const f of files) {
    const p = join(dir, f)
    let code = rewriteKnownPackages(readFileSync(p, 'utf8'))
    if (opts.extraRewrite) code = opts.extraRewrite(code, f)
    const locals = localModules(dir)
    code = code.replace(IMPORT_RE, (m, pre: string, q: string, spec: string) => {
      if (SHIMS[spec]) {
        const s = SHIMS[spec]!
        if (!existsSync(join(dir, s.file))) writeFileSync(join(dir, s.file), s.content)
        return `${pre}${q}./${s.file.replace(/\.\w+$/, '')}${q}`
      }
      const mm = spec.match(/^@reg\/(?:lib\/hooks|[a-z0-9-]+\/[a-z0-9-]+)\/([^/]+)$/)
      if (mm && !spec.startsWith('@reg/shadcn/')) {
        const local = locals.get(mm[1]!) ?? locals.get(kebab(mm[1]!))
        if (local && local !== f.replace(/\.\w+$/, '')) return `${pre}${q}./${local}${q}`
      }
      return m
    })
    writeFileSync(p, code)
  }

  // 2) revisar imports restantes
  for (const f of readdirSync(dir).filter((f) => CODE_RE.test(f))) {
    const code = readFileSync(join(dir, f), 'utf8')
    for (const m of code.matchAll(IMPORT_RE)) {
      const spec = m[3]!
      if (spec.startsWith('.')) continue
      if (spec.startsWith('@reg/')) {
        if (spec === '@reg/lib/utils') continue
        const sh = spec.match(/^@reg\/shadcn\/([a-z0-9-]+)\/([a-z0-9-]+)$/)
        if (sh) {
          if (await ensureShadcn(sh[1]!)) regDeps.add(`shadcn/${sh[1]}`)
          else missingReg.add(spec)
          continue
        }
        const other = spec.match(/^@reg\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)$/)
        if (other && existsSync(join(ITEMS_DIR, other[1]!, other[2]!))) {
          regDeps.add(`${other[1]}/${other[2]}`)
          continue
        }
        if (other) {
          regDeps.add(`${other[1]}/${other[2]}`) // se resuelve tras importar todo
          continue
        }
        missingReg.add(spec)
        continue
      }
      if (spec.startsWith('@/')) {
        missingReg.add(spec)
        continue
      }
      const root = pkgRoot(spec)
      if (root === 'react' || root === 'react-dom') continue
      if (!INSTALLED.has(root)) missingPkgs.add(root)
    }
  }
  if (missingPkgs.size) return { ok: false, reason: `paquetes npm no instalados: ${[...missingPkgs].join(', ')}`, missing: [...missingPkgs] }
  if (missingReg.size) return { ok: false, reason: `imports sin resolver: ${[...missingReg].join(', ')}` }

  // 3) export nombrado
  const mainFile = item.files[0]!
  let main = readFileSync(join(dir, mainFile), 'utf8')
  if (item.exportName === 'default' || !new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let|class)\\s+${item.exportName}\\b|export\\s*\\{[^}]*\\b${item.exportName}\\b`).test(main)) {
    const named =
      main.match(/export\s+default\s+(?:async\s+)?function\s+([A-Z][\w$]*)/)?.[1] ??
      main.match(/export\s+default\s+class\s+([A-Z][\w$]*)/)?.[1] ??
      main.match(/export\s+default\s+(?:React\.)?(?:memo|forwardRef)?\(?\s*([A-Z][\w$]*)\s*\)?\s*;?\s*$/m)?.[1]
    if (named) {
      if (!new RegExp(`export\\s*\\{[^}]*\\b${named}\\b`).test(main) && !new RegExp(`export\\s+(?:const|function)\\s+${named}\\b`).test(main))
        main = main.replace(/\s*$/, `\n\nexport { ${named} }\n`)
      writeFileSync(join(dir, mainFile), main)
      item.exportName = named
    } else if (/export\s+default/.test(main)) {
      item.exportName = 'default'
    }
  }

  // dependencias npm reales (según imports)
  const deps = new Set<string>()
  for (const f of readdirSync(dir).filter((f) => CODE_RE.test(f)))
    for (const m of readFileSync(join(dir, f), 'utf8').matchAll(IMPORT_RE)) {
      const s = m[3]!
      if (s.startsWith('.') || s.startsWith('@reg/')) continue
      const r = pkgRoot(s)
      if (r !== 'react' && r !== 'react-dom') deps.add(r)
    }
  item.dependencies = [...deps].sort()
  item.files = [mainFile, ...readdirSync(dir).filter((f) => CODE_RE.test(f) && f !== mainFile && f !== item.demo).sort()]
  item.registryDependencies = [...regDeps].filter((d) => d !== `${item.library}/${item.name}`).sort()
  writeItem(dir, item)
  return { ok: true }
}

/** Elimina registryDependencies que no existen (tras importar toda la librería) y descarta items con imports @reg rotos. */
export function finalizeLibrary(lib: string, onDrop: (name: string, reason: string) => void) {
  const libDir = join(ITEMS_DIR, lib)
  let changed = true
  while (changed) {
    changed = false
    for (const name of readdirSync(libDir)) {
      const dir = join(libDir, name)
      if (!existsSync(join(dir, 'item.json'))) continue
      for (const f of readdirSync(dir).filter((f) => CODE_RE.test(f))) {
        const code = readFileSync(join(dir, f), 'utf8')
        for (const m of code.matchAll(/['"]@reg\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)['"]/g)) {
          if (m[1] === 'lib') continue
          const target = join(ITEMS_DIR, m[1]!, m[2]!)
          const ok = ['.tsx', '.ts', '.jsx', '.js'].some((e) => existsSync(join(target, m[3]! + e)))
          if (!ok) {
            rmSync(dir, { recursive: true, force: true })
            onDrop(name, `depende de @reg/${m[1]}/${m[2]}/${m[3]} (no disponible)`)
            changed = true
            break
          }
        }
        if (!existsSync(dir)) break
      }
    }
  }
}

/** Heurística nombre/descripción → categorías. */
export function guessCategories(name: string, desc = '', hint = ''): Category[] {
  const s = ` ${hint} ${kebab(name).replace(/-/g, ' ')} ${desc} `.toLowerCase()
  const out: Category[] = []
  const add = (c: Category, re: RegExp) => re.test(s) && !out.includes(c) && out.push(c)
  add('hero', /\bhero\b/)
  add('pricing', /\bpric(e|ing)\b|\bplans?\b|subscription/)
  add('testimonial', /testimonial|review/)
  add('footer', /\bfooter/)
  add('faq', /\bfaq\b|accordion/)
  add('cta', /\bcta\b|call to action|newsletter/)
  add('feature', /\bfeature|bento/)
  add('auth', /\b(login|sign ?in|sign ?up|auth)\b/)
  add('button', /\b(button|btn)s?\b/)
  add('loader', /\b(loader|loading|spinner|preloader|skeleton)\b/)
  add('text-animation', /\b(text|typewriter|type writter|typing|words?|letters?|heading|headline|title|counter|number|ticker)\b/)
  add('background', /\b(background|bg|backdrop|beams?|aurora|noise|particles|shader|gradient|dots|pattern|grid lines|stars)\b/)
  add('toggle', /\b(toggle|switch|checkbox|radio)\b/)
  add('input', /\b(input|textarea|search|otp|phone|upload|dropzone|password|color picker|slider|range|select|combobox|date picker|calendar|tags input|prompt)\b/)
  add('form', /\b(form|contact|subscribe)\b/)
  add('dialog', /\b(modal|dialog|drawer|sheet|popover|lightbox)\b/)
  add('menu', /\b(dropdown|menu|context|command)\b/)
  add('navigation', /\b(nav|navbar|navigation|sidebar|dock|breadcrumb|header|pagination|stepper)\b/)
  add('tabs', /\btabs?\b|segmented/)
  add('table', /\btable\b/)
  add('chart', /\b(chart|graph|spark|donut|bar list|tracker|category bar)\b/)
  add('dashboard', /\b(dashboard|stats?|metrics?|widget|kpi|analytics)\b/)
  add('avatar', /\bavatars?\b/)
  add('badge', /\b(badge|tag|chip|pill)s?\b/)
  add('carousel', /\b(carousel|slides?|slideshow|swiper|marquee)\b/)
  add('media', /\b(image|images|video|gallery|photo|media|player|music|audio)\b/)
  add('feedback', /\b(toast|alert|notification|progress|callout|tooltip|status)\b/)
  add('cursor', /\b(cursor|mouse|pointer|trail)\b/)
  add('scroll', /\b(scroll|parallax|sticky)\b/)
  add('3d', /\b(3d|globe|three|tilt|cube)\b/)
  add('icon', /\bicons?\b/)
  add('list', /\b(list|timeline|feed|tree)\b/)
  add('card', /\bcards?\b/)
  add('effect', /\b(effect|glow|shine|shimmer|spotlight|reveal|blur|hover|magnetic|glass|ripple|beam|border|mask|clip ?path|distortion)\b/)
  add('layout', /\b(layout|container|grid|section|split|masonry|stack)\b/)
  if (!out.length) out.push('misc')
  return out.slice(0, 3)
}

export function removeItem(lib: string, name: string) {
  rmSync(join(ITEMS_DIR, lib, name), { recursive: true, force: true })
}

export function listItems(lib: string): string[] {
  const d = join(ITEMS_DIR, lib)
  if (!existsSync(d)) return []
  return readdirSync(d).filter((n) => existsSync(join(d, n, 'item.json')))
}

export const fileBase = (p: string) => basename(p).replace(/\.\w+$/, '')

export type ItemOverride = Partial<Pick<ItemInput, 'title' | 'description' | 'categories' | 'tags' | 'props' | 'defaultProps' | 'preview'>> & {
  /** reemplaza la lista de props detectadas en vez de mezclarla */
  replaceProps?: boolean
}

/** Mezcla overrides manuales (props, preview, títulos…) sobre los item.json importados. Idempotente. */
export function applyOverridesFor(lib: string, overrides: Record<string, ItemOverride>) {
  for (const [name, o] of Object.entries(overrides)) {
    const dir = join(ITEMS_DIR, lib, name)
    if (!existsSync(join(dir, 'item.json'))) continue
    const item = readItem(dir)
    const { replaceProps, props, defaultProps, preview, ...rest } = o
    Object.assign(item, rest)
    if (props) item.props = replaceProps ? props : { ...(item.props ?? {}), ...props }
    if (defaultProps) item.defaultProps = { ...(item.defaultProps ?? {}), ...defaultProps }
    if (preview) item.preview = { height: 320, layout: 'centered', theme: 'both', ...(item.preview ?? {}), ...preview }
    writeItem(dir, item)
  }
}
