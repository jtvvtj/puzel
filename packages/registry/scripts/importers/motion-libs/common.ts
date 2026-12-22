/**
 * Núcleo compartido de los importers "motion-libs": Motion Primitives, Cult UI, Eldora UI y SmoothUI.
 *
 * Cada fuente publica un registry estilo shadcn, pero con convenciones distintas (alias `@/registry/...`,
 * `@repo/smoothui/...`, paquetes internos, demos en el repo de docs, Next.js…). Este módulo:
 *  - descarga (y cachea) el tarball del repo en GitHub vía `gh api` para leer demos/hooks/estilos;
 *  - escribe cada componente en `items/<lib>/<name>/` con TODOS sus archivos planos (el runtime solo ve
 *    archivos del primer nivel de la carpeta del item);
 *  - reescribe imports: utilidades → `@reg/lib/utils`, otros items → `@reg/<lib>/<x>/<x>`, shadcn →
 *    `@reg/shadcn/<x>/<x>`, `@radix-ui/react-*` → `radix-ui/*`, y vendoriza (copia al item) archivos
 *    auxiliares: hooks, libs internas, shims de Next.js (`next/link`, `next/image`, `next/navigation`…)
 *    y de `react-use-measure`;
 *  - detecta paquetes npm no instalados: si los usa el componente → se omite el item; si solo los usa la
 *    demo → se omite la demo;
 *  - post-proceso: elimina en cascada items cuyos `@reg/*` no existen.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { basename, dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput, PropField } from '../../../src/schema'
import { detectProps, fetchJson, importRegistryItem } from '../shadcn-registry'

export const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
export const ITEMS_DIR = join(REG_ROOT, 'items')
export const HERE = dirname(fileURLToPath(import.meta.url))

const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8'))
export const INSTALLED = new Set<string>([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
const RADIX_SUBPATHS = (() => {
  try {
    return new Set(readdirSync(join(REG_ROOT, 'node_modules', 'radix-ui', 'dist')).filter((f) => f.endsWith('.mjs')).map((f) => f.replace(/\.mjs$/, '')))
  } catch {
    return new Set<string>()
  }
})()

export const pkgRoot = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)
export const kebab = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
export const pascal = (s: string) =>
  kebab(s)
    .split('-')
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join('')
export const titleCase = (s: string) =>
  kebab(s)
    .split('-')
    .map((w) => (/^\d+$/.test(w) ? w : w[0]!.toUpperCase() + w.slice(1)))
    .join(' ')
    .replace(/\bAi\b/g, 'AI')
    .replace(/\bUi\b/g, 'UI')
    .replace(/\bSvg\b/g, 'SVG')
    .replace(/\bCta\b/g, 'CTA')
    .replace(/\bFaq\b/g, 'FAQ')
    .replace(/\bOtp\b/g, 'OTP')
    .replace(/\bXdr\b/g, 'XDR')
    .replace(/\bIos\b/g, 'iOS')
    .replace(/\bIpad\b/g, 'iPad')
    .replace(/\bIphone\b/g, 'iPhone')
    .replace(/\bMacbook\b/g, 'MacBook')

// ---------------------------------------------------------------------------------------------
// Repos de GitHub (tarball cacheado)
// ---------------------------------------------------------------------------------------------
const CACHE = process.env.TGH_IMPORT_CACHE ?? join(tmpdir(), 'tgh-motion-libs-cache')

/** Descarga `owner/repo` (rama por defecto) y devuelve la ruta local extraída. */
export function ensureRepo(repo: string): string {
  const dir = join(CACHE, repo.replace('/', '__'))
  if (existsSync(join(dir, '.ok'))) return dir
  mkdirSync(dir, { recursive: true })
  const tgz = join(CACHE, `${repo.replace('/', '__')}.tgz`)
  console.log(`↓ descargando ${repo}…`)
  const buf = execFileSync('gh', ['api', `repos/${repo}/tarball`], { maxBuffer: 1024 * 1024 * 500 })
  writeFileSync(tgz, buf)
  execFileSync('tar', ['xzf', tgz, '-C', dir, '--strip-components=1'])
  writeFileSync(join(dir, '.ok'), new Date().toISOString())
  return dir
}

export const readIf = (p: string) => (existsSync(p) && statSync(p).isFile() ? readFileSync(p, 'utf8') : null)

/** Busca `<base>` con extensiones típicas (o index.*) y devuelve [ruta, contenido]. */
export function readModule(base: string): [string, string] | null {
  for (const ext of ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts']) {
    const p = base + ext
    const c = readIf(p)
    if (c != null) return [p, c]
  }
  return null
}

/** Vendoriza `<base>/<rel>` (con o sin extensión). El origin es la ruta relativa real, para deduplicar. */
export function vendorFromRoot(base: string, rel: string, fname?: string): { vendor: { fname: string; content: string; origin: string } } | null {
  const mod = readModule(join(base, rel))
  if (!mod) return null
  const relPath = mod[0].slice(base.length + 1)
  const ext = mod[0].match(/\.\w+$/)![0]
  const leaf = relPath.split('/').pop()!.replace(/\.\w+$/, '')
  const name = fname ?? `${leaf === 'index' ? kebab(relPath.split('/').slice(-2, -1)[0] ?? 'index') : kebab(leaf)}${ext}`
  return { vendor: { fname: name, content: mod[1], origin: relPath } }
}

// ---------------------------------------------------------------------------------------------
// Shims (archivos que se vendorizan dentro del item cuando el código los necesita)
// ---------------------------------------------------------------------------------------------
export const SHIMS: Record<string, string> = {
  'next-link.tsx': `// Shim de next/link → <a> (el libro no usa el router de Next.js)
import type { AnchorHTMLAttributes, ReactNode } from 'react'

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string | { pathname?: string; query?: Record<string, string>; hash?: string }
  prefetch?: boolean
  replace?: boolean
  scroll?: boolean
  shallow?: boolean
  passHref?: boolean
  legacyBehavior?: boolean
  locale?: string | false
  children?: ReactNode
}

export default function Link({ href, prefetch, replace, scroll, shallow, passHref, legacyBehavior, locale, ...rest }: LinkProps) {
  void prefetch, void replace, void scroll, void shallow, void passHref, void legacyBehavior, void locale
  const url = typeof href === 'string' ? href : \`\${href.pathname ?? ''}\${href.hash ? '#' + href.hash : ''}\`
  return <a href={url} {...rest} />
}
`,
  'next-image.tsx': `// Shim de next/image → <img> (sin optimizador de imágenes)
import type { CSSProperties, ImgHTMLAttributes } from 'react'

export type StaticImport = { src: string; width?: number; height?: number; blurDataURL?: string }

export type ImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width' | 'height'> & {
  src: string | { src: string; width?: number; height?: number }
  width?: number | string
  height?: number | string
  fill?: boolean
  priority?: boolean
  quality?: number
  placeholder?: string
  blurDataURL?: string
  unoptimized?: boolean
  loader?: unknown
  sizes?: string
}

export default function Image({ src, fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...rest }: ImageProps) {
  void quality, void placeholder, void blurDataURL, void unoptimized, void loader
  const url = typeof src === 'string' ? src : src.src
  const fillStyle: CSSProperties = fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%' } : {}
  return <img src={url} loading={priority ? 'eager' : 'lazy'} style={{ ...fillStyle, ...style }} {...rest} />
}
`,
  'next-navigation.ts': `// Shim de next/navigation para el libro (sin router): valores estáticos y no-ops
export function usePathname() {
  return typeof window !== 'undefined' ? window.location.pathname : '/'
}
export function useSearchParams() {
  return new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
}
export function useParams<T extends Record<string, string> = Record<string, string>>() {
  return {} as T
}
export function useRouter() {
  return { push: (_: string) => {}, replace: (_: string) => {}, back: () => {}, forward: () => {}, refresh: () => {}, prefetch: (_: string) => {} }
}
export function redirect(_: string): never {
  throw new Error('redirect no disponible en el libro')
}
export function notFound(): never {
  throw new Error('notFound no disponible en el libro')
}
`,
  'next-dynamic.tsx': `// Shim de next/dynamic → React.lazy + Suspense
import { lazy, Suspense, type ComponentType } from 'react'

export default function dynamic<P extends object>(loader: () => Promise<ComponentType<P> | { default: ComponentType<P> }>, opts?: { loading?: ComponentType; ssr?: boolean }) {
  const L = lazy(async () => {
    const m = await loader()
    return 'default' in (m as object) ? (m as { default: ComponentType<P> }) : { default: m as ComponentType<P> }
  })
  const Fallback = opts?.loading
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={Fallback ? <Fallback /> : null}>
        <L {...(props as P & JSX.IntrinsicAttributes)} />
      </Suspense>
    )
  }
}
`,
  'use-measure.ts': `// Reemplazo mínimo de react-use-measure (ResizeObserver) para no añadir dependencias
import { useCallback, useEffect, useState } from 'react'

export type RectReadOnly = { x: number; y: number; width: number; height: number; top: number; right: number; bottom: number; left: number }
const EMPTY: RectReadOnly = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 }

export default function useMeasure(_opts?: unknown): [(el: Element | null) => void, RectReadOnly, () => void] {
  const [el, setEl] = useState<Element | null>(null)
  const [bounds, setBounds] = useState<RectReadOnly>(EMPTY)
  const ref = useCallback((node: Element | null) => setEl(node), [])
  const measure = useCallback(() => {
    if (!el) return
    const r = el.getBoundingClientRect()
    setBounds({ x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left })
  }, [el])
  useEffect(() => {
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [el, measure])
  return [ref, bounds, measure]
}
`,
}

let LUCIDE: Set<string> | null = null
const FA_BRANDS = new Set(['apple', 'aws', 'docker', 'github', 'google', 'instagram', 'linkedin', 'node-js', 'react', 'twitter', 'facebook', 'discord', 'youtube', 'slack', 'figma', 'npm', 'js', 'python', 'stripe', 'x-twitter', 'dribbble', 'medium', 'twitch', 'tiktok', 'spotify', 'vuejs', 'angular', 'sass', 'css3', 'html5', 'windows', 'android', 'linux', 'gitlab', 'bitbucket', 'whatsapp', 'telegram', 'reddit', 'pinterest', 'paypal', 'shopify', 'wordpress', 'chrome', 'firefox', 'safari'])

/** Genera un módulo con los íconos pedidos: radix → lucide-react si existe; resto → @iconify/react. */
export function iconCompat(spec: string, names: string[]): string {
  if (!LUCIDE) {
    try {
      const req = createRequire(join(REG_ROOT, 'package.json'))
      LUCIDE = new Set(Object.keys(req('lucide-react') as object))
    } catch {
      LUCIDE = new Set()
    }
  }
  const lucide: string[] = []
  const iconify: [string, string][] = []
  for (const raw of names) {
    const n = raw.split(/\s+as\s+/)[0]!.trim()
    if (spec === '@radix-ui/react-icons') {
      const base = n.replace(/Icon$/, '')
      const alias: Record<string, string> = { Reset: 'RotateCcw', Cross1: 'X', Cross2: 'X', HamburgerMenu: 'Menu', StarFilled: 'Star', DotsHorizontal: 'Ellipsis', DotsVertical: 'EllipsisVertical', MagnifyingGlass: 'Search', ExternalLink: 'ExternalLink', Exit: 'LogOut', Gear: 'Settings' }
      const l = alias[base] ?? base
      if (LUCIDE.has(l)) lucide.push(`${l} as ${n}`)
      else iconify.push([n, `radix-icons:${kebab(base)}`])
    } else {
      const set = spec.split('/')[1]!
      const body = kebab(n.replace(/^(Fa|Si|Md|Go|Io5?|Bi|Ri|Tb|Lu|Hi2?|Ai|Bs|Fi|Gr|Vsc|Ti|Cg|Pi)(?=[A-Z0-9])/, ''))
      const icon =
        set === 'fa' || set === 'fa6' ? (FA_BRANDS.has(body) ? `fa-brands:${body}` : `fa-solid:${body}`)
        : set === 'si' ? `simple-icons:${body.replace(/-/g, '')}`
        : set === 'md' ? `ic:${body.startsWith('outline-') || body.startsWith('round-') ? body : 'baseline-' + body}`
        : set === 'go' ? `octicon:${body}-16`
        : set === 'tb' ? `tabler:${body}`
        : set === 'lu' ? `lucide:${body}`
        : set === 'hi' || set === 'hi2' ? `heroicons:${body.replace(/^outline-/, '')}`
        : set === 'bi' ? `bx:${body}`
        : set === 'ri' ? `ri:${body}`
        : set === 'io5' || set === 'io' ? `ion:${body}`
        : `mdi:${body}`
      iconify.push([n, icon])
    }
  }
  const lines = [`// Compatibilidad: '${spec}' no está instalado en el registry; equivalentes con lucide-react / @iconify/react`]
  if (lucide.length) lines.push(`export { ${lucide.join(', ')} } from 'lucide-react'`)
  if (iconify.length) {
    lines.push(`import { Icon } from '@iconify/react'`, `import type { SVGProps } from 'react'`, '')
    lines.push(`type P = Omit<SVGProps<SVGSVGElement>, 'ref'> & { size?: number | string; color?: string; title?: string }`)
    lines.push(`const make = (icon: string) => ({ size, color, title, style, ...rest }: P) => <Icon icon={icon} width={size ?? '1em'} height={size ?? '1em'} style={{ color, ...style }} aria-label={title} {...rest} />`)
    for (const [n, icon] of iconify) lines.push(`export const ${n} = make('${icon}')`)
  }
  return lines.join('\n') + '\n'
}

/** Reemplaza imports de fuentes de Next/Geist por objetos vacíos (el libro usa la fuente del sistema). */
function stripFontImports(code: string): string {
  return code
    .replace(/import\s*\{([^}]+)\}\s*from\s*['"](?:next\/font\/[^'"]+|geist\/font\/[^'"]+)['"];?/g, (_m, names: string) =>
      names
        .split(',')
        .map((n) => n.trim().split(/\s+as\s+/).pop()!.trim())
        .filter(Boolean)
        .map((n) => `const ${n} = Object.assign((_opts?: unknown) => ({ className: '', variable: '', style: {} }), { className: '', variable: '', style: {} })`)
        .join('\n'),
    )
    .replace(/import\s+(\w+)\s+from\s*['"]next\/font\/local['"];?/g, (_m, n: string) => `const ${n} = (_opts?: unknown) => ({ className: '', variable: '', style: {} })`)
}

// ---------------------------------------------------------------------------------------------
// Reescritura de imports
// ---------------------------------------------------------------------------------------------
export type VendorFile = { fname: string; content: string; origin: string }
export type Resolution =
  | { reg: string } // "<lib>/<name>" → @reg/<lib>/<name>/<name>
  | { regPath: string } // ruta @reg completa, ej "@reg/shadcn/button/button"
  | { vendor: VendorFile } // archivo copiado dentro del item → ./fname
  | { spec: string } // reemplazo literal
  | { drop: true } // import a eliminar (ej. CSS de docs)

export type LibResolver = (spec: string, ctx: { origin: string; absolute: string | null }) => Resolution | null

export type SourceFile = { fname: string; content: string; origin: string }

const IMPORT_RE = /((?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?|import\s*\(\s*)(['"])([^'"]+)\2/g

/** resultado del procesado de un conjunto de archivos (componente o demo) */
type Processed = { files: Map<string, string>; regDeps: Set<string>; shadcnDeps: Set<string>; missing: Set<string>; unresolved: Set<string> }

export function processFiles(roots: SourceFile[], library: string, resolver: LibResolver, existing?: Map<string, string>): Processed {
  const out: Processed = { files: new Map(existing ?? []), regDeps: new Set(), shadcnDeps: new Set(), missing: new Set(), unresolved: new Set() }
  const originToFname = new Map<string, string>()
  const queue: SourceFile[] = []
  const add = (f: SourceFile): string => {
    const prev = originToFname.get(f.origin)
    if (prev) return prev
    let fname = f.fname
    let i = 2
    while (out.files.has(fname) && ![...originToFname.entries()].some(([o, n]) => n === fname && o === f.origin)) {
      fname = f.fname.replace(/(\.\w+)$/, `-${i++}$1`)
    }
    originToFname.set(f.origin, fname)
    out.files.set(fname, '') // reserva
    queue.push({ ...f, fname })
    return fname
  }
  for (const r of roots) add(r)
  while (queue.length) {
    const f = queue.shift()!
    if (!/\.(t|j)sx?$/.test(f.fname)) {
      out.files.set(f.fname, f.content)
      continue
    }
    let code = stripFontImports(f.content)
    const localSpecs = new Set<string>()
    // paquetes de íconos no instalados → archivo compat generado (lucide-react / @iconify/react)
    code = code.replace(/import\s*\{([^}]+)\}\s*from\s*(['"])(@radix-ui\/react-icons|react-icons\/[a-z0-9]+)\2;?/g, (_m, names: string, _q: string, spec: string) => {
      const list = names.split(',').map((n) => n.trim()).filter(Boolean)
      const fname = add({ fname: `icons-${kebab(spec.replace(/^@radix-ui\/react-/, 'radix-').replace(/^react-icons\//, 'ri-'))}.tsx`, content: iconCompat(spec, list), origin: `icons:${spec}:${list.join(',')}` })
      localSpecs.add(`./${fname.replace(/\.tsx$/, '')}`)
      return `import { ${list.join(', ')} } from './${fname.replace(/\.tsx$/, '')}'`
    })
    code = code.replace(/^\s*['"]use (client|server)['"];?\s*\n/m, (m) => m) // se conserva (inofensivo)
    code = code.replace(IMPORT_RE, (m, pre: string, q: string, spec: string) => {
      if (localSpecs.has(spec)) return m
      const r = resolveSpec(spec, f.origin, library, resolver)
      if (!r) {
        if (spec.startsWith('.')) out.unresolved.add(`${f.origin} → ${spec}`)
        else if (spec.startsWith('@/') || spec.startsWith('~/') || spec.startsWith('@repo/') || spec.startsWith('@docs/') || spec.startsWith('@smoothui/'))
          out.unresolved.add(`${f.origin} → ${spec}`)
        else {
          const root = pkgRoot(spec)
          if (!INSTALLED.has(root) && root !== 'react' && root !== 'react-dom') out.missing.add(root)
        }
        return m
      }
      if ('drop' in r) return ''
      if ('reg' in r) {
        out.regDeps.add(r.reg)
        const n = r.reg.split('/')[1]!
        return `${pre}${q}@reg/${r.reg}/${n}${q}`
      }
      if ('regPath' in r) {
        const id = r.regPath.replace(/^@reg\//, '').split('/').slice(0, 2).join('/')
        if (id.startsWith('shadcn/')) out.shadcnDeps.add(id.split('/')[1]!)
        out.regDeps.add(id)
        return `${pre}${q}${r.regPath}${q}`
      }
      if ('spec' in r) {
        const root = pkgRoot(r.spec)
        if (!r.spec.startsWith('.') && !r.spec.startsWith('@reg/') && !INSTALLED.has(root) && root !== 'react' && root !== 'react-dom') out.missing.add(root)
        return `${pre}${q}${r.spec}${q}`
      }
      const fname = add(r.vendor)
      return `${pre}${q}./${fname.replace(/\.(t|j)sx?$/, '')}${q}`
    })
    out.files.set(f.fname, code)
  }
  for (const [k, v] of out.files) if (v === '' && !existing?.has(k)) out.files.delete(k)
  return out
}

function resolveSpec(spec: string, origin: string, library: string, resolver: LibResolver): Resolution | null {
  const absolute = spec.startsWith('.') ? posix.normalize(posix.join(posix.dirname(origin), spec)) : null
  const lib = resolver(spec, { origin, absolute })
  if (lib) return lib
  // genéricos
  if (spec === 'cn' || spec === '@/lib/utils' || /^@\/registry\/[^/]+\/lib\/utils$/.test(spec) || /(^|\/)lib\/utils$/.test(spec) && spec.startsWith('@'))
    return { spec: '@reg/lib/utils' }
  if (/\.css$/.test(spec) && !/\.module\.css$/.test(spec)) return { drop: true }
  if (spec === 'framer-motion') return { spec: 'motion/react' }
  if (spec === 'react-use-measure') return { vendor: { fname: 'use-measure.ts', content: SHIMS['use-measure.ts']!, origin: 'shim:use-measure' } }
  if (spec === 'next/link') return { vendor: { fname: 'next-link.tsx', content: SHIMS['next-link.tsx']!, origin: 'shim:next-link' } }
  if (spec === 'next/image' || spec === 'next/dist/shared/lib/get-img-props') return { vendor: { fname: 'next-image.tsx', content: SHIMS['next-image.tsx']!, origin: 'shim:next-image' } }
  if (spec === 'next/navigation') return { vendor: { fname: 'next-navigation.ts', content: SHIMS['next-navigation.ts']!, origin: 'shim:next-navigation' } }
  if (spec === 'next/dynamic') return { vendor: { fname: 'next-dynamic.tsx', content: SHIMS['next-dynamic.tsx']!, origin: 'shim:next-dynamic' } }
  if (spec === '@radix-ui/react-use-controllable-state' || spec === '@radix-ui/react-compose-refs' || spec === '@radix-ui/react-use-callback-ref')
    return { spec: 'radix-ui/internal' }
  const rx = spec.match(/^@radix-ui\/react-(.+)$/)
  if (rx && RADIX_SUBPATHS.has(rx[1]!)) return { spec: `radix-ui/${rx[1]}` }
  const ui = spec.match(/^@\/components\/ui\/([\w-]+)$/)
  if (ui) return { regPath: `@reg/shadcn/${ui[1]}/${ui[1]}` }
  return null
}

// ---------------------------------------------------------------------------------------------
// Export / props / categorías
// ---------------------------------------------------------------------------------------------
/** Devuelve [exportName, nombreDelComponente] (exportName puede ser 'default'). */
export function detectExport(code: string, name: string): [string, string] {
  const named = new Set<string>()
  for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) named.add(m[1]!)
  for (const m of code.matchAll(/export\s*\{([^}]+)\}(?!\s*from)/g))
    for (const part of m[1]!.split(',')) {
      const p = part.trim()
      if (!p || p.startsWith('type ')) continue
      const [orig, alias] = p.split(/\s+as\s+/).map((s) => s.trim())
      if (alias === 'default') continue
      named.add(alias ?? orig!)
    }
  const def =
    code.match(/export\s+default\s+(?:async\s+)?function\s+([A-Z][\w$]*)/)?.[1] ??
    code.match(/export\s+default\s+(?:memo|forwardRef|React\.memo|React\.forwardRef)?\(?\s*([A-Z][\w$]*)\s*\)?;?\s*$/m)?.[1] ??
    code.match(/export\s*\{[^}]*\b([A-Z][\w$]*)\s+as\s+default\b/)?.[1]
  const want = pascal(name)
  if (named.has(want)) return [want, want]
  const lower = want.toLowerCase()
  const ci = [...named].find((e) => e.toLowerCase() === lower)
  if (ci) return [ci, ci]
  if (def) return ['default', def]
  if (/export\s+default/.test(code)) return ['default', want]
  const comp = [...named].find((e) => /^[A-Z]/.test(e) && !/(Props|Variants|Context|Provider|Item|Trigger|Content)$/.test(e))
  if (comp) return [comp, comp]
  const any = [...named].find((e) => /^[A-Z]/.test(e))
  return [any ?? want, any ?? want]
}

export function guessProps(code: string, compName: string): Record<string, PropField> {
  let props = detectProps(code, compName)
  if (Object.keys(props).length <= 1) {
    // segundo intento: la primera interface/type *Props del archivo
    const m = code.match(/(?:interface|type)\s+([A-Z]\w*)Props\b/)
    if (m && m[1] !== compName) props = { ...detectProps(code, m[1]!), ...props }
  }
  // children solo si el componente principal realmente lo recibe
  return props
}

const CAT_RULES: [RegExp, Category][] = [
  [/(^|-)(text|heading|typewriter|letter|word|words|spacing|scramble|shimmer|morph-text|roll|rolling-text|gif|paragraph|pixel-heading|blur-in|fade-text|wavy|pull-up|seperate|slide-text|reveal-text|shine|ransom|rise|crossfade|gravity-letters|perspective-text|kinetic|wave-text|bottom-up|top-down|line-by-line|scale-letter|font-weight)(-|$)/, 'text-animation'],
  [/(^|-)(bg|background|grid|pattern|beams?|ripple|aurora|dither|fractal|guides|bands|shapes|hacker|novatrix|photon|stripe|flow-field|magnetic-field|gravity-stars|circuit)(-|$)/, 'background'],
  [/(^|-)(hero|header)(-|$)/, 'hero'],
  [/(^|-)(button|btn)(-|$)/, 'button'],
  [/(^|-)(card|cards|stack|deck)(-|$)/, 'card'],
  [/(^|-)(loader|loading|spinner|skeleton|preloader|progress|meter)(-|$)/, 'loader'],
  [/(^|-)(input|field|textarea|otp|picker|select|combobox|slider|scrubber|dropzone|upload|search|composer|number-field|checkbox|radio)(-|$)/, 'input'],
  [/(^|-)(form|auth|poll|voting|wizard|onboarding)(-|$)/, 'form'],
  [/(^|-)(switch|toggle)(-|$)/, 'toggle'],
  [/(^|-)(nav|navbar|navigation|dock|breadcrumb|pagination|sidebar|menubar|toolbar|island|tabs-illustration)(-|$)/, 'navigation'],
  [/(^|-)(features?|bento|integrations|frameworks|sticky-section)(-|$)/, 'feature'],
  [/(^|-)(pricing|price)(-|$)/, 'pricing'],
  [/(^|-)(testimonials?|testimonal|reviews?|tweet)(-|$)/, 'testimonial'],
  [/(^|-)footer(-|$)/, 'footer'],
  [/(^|-)cta(-|$)/, 'cta'],
  [/(^|-)faq(-|$)/, 'faq'],
  [/(^|-)(dialog|modal|drawer|popover|panel|tooltip|disclosure|expandable|sheet)(-|$)/, 'dialog'],
  [/(^|-)(menu|dropdown|command|context-menu)(-|$)/, 'menu'],
  [/(^|-)(tabs|segmented|accordion|collapsible)(-|$)/, 'tabs'],
  [/(^|-)(table|kanban|sortable)(-|$)/, 'table'],
  [/(^|-)(chart|graph|analytics|contribution|tally|stats)(-|$)/, 'chart'],
  [/(^|-)(list|tree|file-tree|tags)(-|$)/, 'list'],
  [/(^|-)(image|video|media|player|photo|youtube|gallery|comparison|browser|iphone|ipad|macbook|mac-screen|apple|display|safari|phone|keyboard|watch)(-|$)/, 'media'],
  [/(^|-)(carousel|marquee|slider|coverflow|logo-cloud|logo-carousel|infinite)(-|$)/, 'carousel'],
  [/(^|-)(badge|eyebrow|kbd|tag|chip)(-|$)/, 'badge'],
  [/(^|-)(avatar|team|people)(-|$)/, 'avatar'],
  [/(^|-)(toast|notification|alert|empty|feedback)(-|$)/, 'feedback'],
  [/(^|-)cursor(-|$)/, 'cursor'],
  [/(^|-)(scroll|parallax|in-view)(-|$)/, 'scroll'],
  [/(^|-)(3d|globe|three|orb|tilt|carousel-3d|holographic)(-|$)/, '3d'],
  [/(^|-)(icon|icons|favicon)(-|$)/, 'icon'],
  [/(^|-)(glow|spotlight|blur|border-beam|border-trail|beam|effect|lens|glass|magnetic|gooey|shader|transition|halo|sweep|squircle|clip|mask|warp|emboss|sheen|foil)(-|$)/, 'effect'],
]

export function guessCategories(name: string, desc = '', hint?: string): Category[] {
  const cats: Category[] = []
  const hay = name.toLowerCase()
  for (const [re, c] of CAT_RULES) if (re.test(hay) && !cats.includes(c)) cats.push(c)
  if (!cats.length) {
    const d = desc.toLowerCase()
    if (/background/.test(d)) cats.push('background')
    else if (/\btext\b|typing|letters?|words?/.test(d)) cats.push('text-animation')
    else if (/button/.test(d)) cats.push('button')
    else if (/card/.test(d)) cats.push('card')
    else if (/input|form/.test(d)) cats.push('input')
    else if (/animation|animated|motion|effect/.test(d)) cats.push('effect')
  }
  if (hint && !cats.includes(hint as Category)) cats.unshift(hint as Category)
  if (!cats.length) cats.push('misc')
  return cats.slice(0, 3)
}

const FILL_CATS: Category[] = ['background', 'hero', 'feature', 'pricing', 'testimonial', 'footer', 'cta', 'faq']
export function guessPreview(cats: Category[], isBlock = false): NonNullable<ItemInput['preview']> {
  if (isBlock) return { height: 640, layout: 'fill', theme: 'both' }
  if (cats[0] === 'background') return { height: 420, layout: 'fill', theme: 'both' }
  if (FILL_CATS.includes(cats[0]!)) return { height: 560, layout: 'fill', theme: 'both' }
  return { height: 360, layout: 'centered', theme: 'both' }
}

// ---------------------------------------------------------------------------------------------
// CSS de registries shadcn → Tailwind v4
// ---------------------------------------------------------------------------------------------
function cssObjToString(obj: Record<string, unknown>, indent = ''): string {
  return Object.entries(obj)
    .map(([k, v]) => {
      if (v && typeof v === 'object') {
        const inner = cssObjToString(v as Record<string, unknown>, indent + '  ')
        if (!inner.trim() && k.startsWith('@apply')) return `${indent}${k};`
        return `${indent}${k} {\n${inner}\n${indent}}`
      }
      return `${indent}${k}: ${String(v)};`
    })
    .join('\n')
}

export type RegistryCss = {
  cssVars?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> }
  css?: Record<string, unknown>
  tailwind?: { config?: { theme?: { extend?: { keyframes?: Record<string, unknown>; animation?: Record<string, string> } } } }
}
export function registryCss(item: RegistryCss, extra = ''): string {
  const parts: string[] = []
  const theme = { ...(item.cssVars?.theme ?? {}) }
  const anim = item.tailwind?.config?.theme?.extend?.animation ?? {}
  for (const [k, v] of Object.entries(anim)) theme[`animate-${k}`] = v
  if (Object.keys(theme).length) parts.push(`@theme inline {\n${Object.entries(theme).map(([k, v]) => `  --${k.replace(/^--/, '')}: ${v};`).join('\n')}\n}`)
  const kf = item.tailwind?.config?.theme?.extend?.keyframes ?? {}
  for (const [k, v] of Object.entries(kf)) parts.push(cssObjToString({ [`@keyframes ${k}`]: v }))
  const light = item.cssVars?.light ?? {}
  const dark = item.cssVars?.dark ?? {}
  if (Object.keys(light).length) parts.push(`:root {\n${Object.entries(light).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`)
  if (Object.keys(dark).length) parts.push(`.dark {\n${Object.entries(dark).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`)
  if (item.css && Object.keys(item.css).length) parts.push(cssObjToString(item.css))
  if (extra.trim()) parts.push(extra.trim())
  return parts.join('\n\n')
}

// ---------------------------------------------------------------------------------------------
// Escritura de items
// ---------------------------------------------------------------------------------------------
export type ItemOverride = Partial<Pick<ItemInput, 'title' | 'description' | 'categories' | 'tags' | 'props' | 'defaultProps' | 'preview' | 'exportName'>> & {
  /** CSS Tailwind v4 extra (keyframes/@theme) que se añade a theme.css */
  extraCss?: string
  /** no importar */
  skip?: string
}

export type BuildInput = {
  library: string
  name: string
  title?: string
  description?: string
  categories: Category[]
  files: SourceFile[] // el primero es el principal
  demo?: SourceFile | null
  /** archivos extra que la demo necesita y aún no están en files */
  dependencies?: string[]
  css?: string
  isBlock?: boolean
  sourceUrl: string
  repo: string
  license?: string
  author?: string
  tags?: string[]
  override?: ItemOverride
}

export type BuildResult = { id: string; ok: boolean; reason?: string; missing?: string[] }

export function buildItem(input: BuildInput, resolver: LibResolver): BuildResult {
  const id = `${input.library}/${input.name}`
  const dir = join(ITEMS_DIR, input.library, input.name)
  if (input.override?.skip) return { id, ok: false, reason: input.override.skip }
  const comp = processFiles(input.files, input.library, resolver)
  if (comp.missing.size) return { id, ok: false, reason: `paquetes npm no instalados: ${[...comp.missing].join(', ')}`, missing: [...comp.missing] }
  if (comp.unresolved.size) return { id, ok: false, reason: `imports sin resolver: ${[...comp.unresolved].slice(0, 3).join(' | ')}` }

  let files = comp.files
  let demoName: string | undefined
  const demoNotes: string[] = []
  const regDeps = new Set(comp.regDeps)
  const shadcnDeps = new Set(comp.shadcnDeps)
  if (input.demo) {
    const d = processFiles([{ ...input.demo, fname: 'demo.tsx' }], input.library, resolver, comp.files)
    if (d.missing.size || d.unresolved.size) demoNotes.push(`demo omitida (${[...d.missing, ...d.unresolved].slice(0, 2).join(', ')})`)
    else {
      let demo = d.files.get('demo.tsx')!
      demo = ensureDefaultExport(demo)
      d.files.set('demo.tsx', demo)
      files = d.files
      demoName = 'demo.tsx'
      d.regDeps.forEach((r) => regDeps.add(r))
      d.shadcnDeps.forEach((r) => shadcnDeps.add(r))
    }
  }
  // self-import (demo importando el propio item vía @reg) → relativo
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const selfRe = new RegExp(`@reg/${input.library}/${input.name}/`, 'g')
  for (const [fname, content] of files) writeFileSync(join(dir, fname), content.replace(selfRe, './'))
  regDeps.delete(id)

  const fileList = [...files.keys()].filter((f) => f !== 'demo.tsx' && /\.(t|j)sx?$/.test(f))
  const main = files.get(input.files[0]!.fname) ?? files.get(fileList[0]!)!
  const [autoExport, compName] = detectExport(main, input.name)
  const exportName = input.override?.exportName ?? autoExport
  const css = registryCss({}, [input.css ?? '', input.override?.extraCss ?? ''].join('\n'))
  if (css.trim()) writeFileSync(join(dir, 'theme.css'), css + '\n')

  const autoProps = guessProps(main, compName)
  const props = { ...autoProps, ...(input.override?.props ?? {}) }
  const cats = input.override?.categories ?? input.categories
  const item: ItemInput = {
    name: input.name,
    title: input.override?.title ?? input.title ?? titleCase(input.name),
    description: input.override?.description ?? input.description ?? '',
    library: input.library,
    categories: cats,
    tags: [...new Set([...(input.tags ?? []), ...(input.override?.tags ?? [])])],
    platforms: ['web'],
    runtime: 'react',
    exportName,
    files: [input.files[0]!.fname, ...fileList.filter((f) => f !== input.files[0]!.fname), ...[...files.keys()].filter((f) => /\.css$/.test(f))],
    ...(demoName ? { demo: demoName } : {}),
    ...(css.trim() ? { tailwindCss: 'theme.css' } : {}),
    dependencies: input.dependencies ?? [],
    registryDependencies: [...regDeps].sort(),
    props,
    defaultProps: input.override?.defaultProps ?? {},
    preview: input.override?.preview ?? guessPreview(cats, input.isBlock),
    source: {
      url: input.sourceUrl,
      repo: input.repo,
      license: input.license ?? 'MIT',
      licenseKind: 'permissive',
      ...(input.author ? { author: input.author } : {}),
    },
    status: 'untested',
    addedAt: new Date().toISOString().slice(0, 10),
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  ;(globalThis as { __shadcnNeeded?: Set<string> }).__shadcnNeeded ??= new Set()
  shadcnDeps.forEach((s) => (globalThis as unknown as { __shadcnNeeded: Set<string> }).__shadcnNeeded.add(s))
  return { id, ok: true, ...(demoNotes.length ? { reason: demoNotes.join('; ') } : {}) }
}

/** Garantiza `export default` en una demo (usa el primer componente exportado). */
export function ensureDefaultExport(code: string): string {
  if (/export\s+default\b/.test(code)) return code
  const m = code.match(/export\s+(?:function|const)\s+([A-Z][\w$]*)/)
  if (m) return `${code.trimEnd()}\n\nexport default ${m[1]}\n`
  const f = code.match(/(?:^|\n)(?:function|const)\s+([A-Z][\w$]*)/)
  if (f) return `${code.trimEnd()}\n\nexport default ${f[1]}\n`
  return code
}

// ---------------------------------------------------------------------------------------------
// shadcn base (items/shadcn lo arma su propio importer: aquí solo se crea si no existe)
// ---------------------------------------------------------------------------------------------
export async function ensureShadcnBase(names: Iterable<string>): Promise<string[]> {
  const failed: string[] = []
  for (const n of names) {
    if (existsSync(join(ITEMS_DIR, 'shadcn', n, 'item.json'))) continue
    try {
      await importRegistryItem({
        library: 'shadcn',
        url: `https://ui.shadcn.com/r/styles/new-york-v4/${n}.json`,
        categories: guessCategories(n),
        sourceUrl: `https://ui.shadcn.com/docs/components/${n}`,
        license: { license: 'MIT', licenseKind: 'permissive', repo: 'https://github.com/shadcn-ui/ui' },
      })
      console.log(`  + shadcn/${n} (base)`)
    } catch (e) {
      failed.push(`${n}: ${String(e)}`)
    }
  }
  return failed
}

// ---------------------------------------------------------------------------------------------
// Post-proceso: borra en cascada items cuyos imports @reg/* (o relativos) no resuelven
// ---------------------------------------------------------------------------------------------
const resolveReg = (spec: string) => {
  const rel = spec.startsWith('@reg/lib/') ? join(REG_ROOT, 'lib', spec.slice(9)) : join(ITEMS_DIR, spec.slice(5))
  return ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts'].some((ext) => existsSync(rel + ext) && statSync(rel + ext).isFile())
}

export function pruneBroken(library: string, onDrop: (name: string, reason: string) => void) {
  for (let pass = 0; pass < 10; pass++) {
    let changed = false
    for (const name of listItems(library)) {
      const dir = join(ITEMS_DIR, library, name)
      const item = JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')) as ItemInput
      const check = (files: string[]) => {
        for (const f of files) {
          if (!/\.(t|j)sx?$/.test(f)) continue
          const code = readIf(join(dir, f))
          if (code == null) return `falta ${f}`
          for (const m of code.matchAll(/(?:from\s+|import\s+|import\()['"]([^'"]+)['"]/g)) {
            const s = m[1]!
            if (s.startsWith('@reg/') && !resolveReg(s)) return `import inexistente ${s}`
            if (s.startsWith('.') && !['', '.tsx', '.ts', '.jsx', '.js', '.css'].some((e) => existsSync(join(dir, s + e)))) return `relativo inexistente ${s}`
          }
        }
        return null
      }
      const compErr = check(item.files)
      if (compErr) {
        rmSync(dir, { recursive: true, force: true })
        onDrop(name, compErr)
        changed = true
        continue
      }
      if (item.demo) {
        const demoErr = check([item.demo])
        if (demoErr) {
          rmSync(join(dir, item.demo), { force: true })
          delete item.demo
          writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
          console.log(`  · ${library}/${name}: demo quitada (${demoErr})`)
          changed = true
        }
      }
      // registryDependencies inexistentes
      const deps = (item.registryDependencies ?? []).filter((d) => existsSync(join(ITEMS_DIR, d, 'item.json')))
      if (deps.length !== (item.registryDependencies ?? []).length) {
        item.registryDependencies = deps
        writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
      }
    }
    if (!changed) break
  }
}

export function listItems(library: string): string[] {
  const d = join(ITEMS_DIR, library)
  if (!existsSync(d)) return []
  return readdirSync(d).filter((n) => existsSync(join(d, n, 'item.json')))
}

export function writeLibrary(library: string, info: { title: string; url: string; repo: string; license: string; notes?: string }, licenseText: string) {
  const d = join(ITEMS_DIR, library)
  mkdirSync(d, { recursive: true })
  writeFileSync(join(d, 'library.json'), JSON.stringify({ library, title: info.title, url: info.url, repo: info.repo, license: info.license, licenseKind: 'permissive', ...(info.notes ? { notes: info.notes } : {}) }, null, 2) + '\n')
  writeFileSync(join(d, 'LICENSE'), licenseText.endsWith('\n') ? licenseText : licenseText + '\n')
}

/** Carga una demo propia (escrita a mano, en español) si existe: scripts/importers/motion-libs/demos/<lib>/<name>.tsx */
export function customDemo(library: string, name: string): SourceFile | null {
  const p = join(HERE, 'demos', library, `${name}.tsx`)
  const c = readIf(p)
  return c ? { fname: 'demo.tsx', content: c, origin: `custom-demo:${library}/${name}` } : null
}

export type RunArgs = { only: Set<string> | null; force: boolean }
export function parseArgs(): RunArgs {
  const argv = process.argv.slice(2)
  const only = argv.flatMap((a, i) => (a === '--only' && argv[i + 1] ? argv[i + 1]!.split(',') : []))
  return { only: only.length ? new Set(only) : null, force: argv.includes('--force') }
}

/** Ejecuta en orden y reporta. */
export async function runAll(library: string, jobs: (() => BuildResult | Promise<BuildResult>)[]) {
  const results: BuildResult[] = []
  for (const j of jobs) {
    try {
      const r = await j()
      results.push(r)
      console.log(r.ok ? `+ ${r.id}${r.reason ? `  (${r.reason})` : ''}` : `- ${r.id}: ${r.reason}`)
    } catch (e) {
      console.log(`! error: ${String(e)}`)
    }
  }
  const needed = (globalThis as { __shadcnNeeded?: Set<string> }).__shadcnNeeded ?? new Set<string>()
  const failed = await ensureShadcnBase(needed)
  for (const f of failed) console.log(`  ! shadcn base no importado: ${f}`)
  const dropped: string[] = []
  pruneBroken(library, (n, r) => {
    dropped.push(`${n}: ${r}`)
    console.log(`  ✂ ${library}/${n} eliminado (${r})`)
  })
  const ok = listItems(library).length
  const missing = new Set(results.flatMap((r) => r.missing ?? []))
  console.log(`\n${library}: ${ok} items escritos · ${results.filter((r) => !r.ok).length} omitidos · ${dropped.length} podados`)
  if (missing.size) console.log(`paquetes faltantes: ${[...missing].join(', ')}`)
  writeFileSync(
    join(HERE, `report-${library}.json`),
    JSON.stringify({ ok, skipped: results.filter((r) => !r.ok).map((r) => `${r.id}: ${r.reason}`), dropped, missing: [...missing] }, null, 2) + '\n',
  )
  return { results, dropped, missing }
}

export { fetchJson, basename }
