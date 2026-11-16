/**
 * Importer de Animate UI (MIT + Commons Clause → restricted).
 *
 *   tsx scripts/importers/animate-ui.ts [--force] [--only name1,name2]
 *
 * Fuente: registry v1 servido en https://animate-ui.com/r/<name>.json. La lista completa se descubre del
 * árbol del repo imskyleen/animate-ui (apps/v1/apps/www/public/r) vía `gh api`; el registry.json de la v2
 * solo lista íconos/backgrounds y depende del paquete npm @animate-ui/react (no instalado).
 *
 * Normalización:
 *  - nombres: "components-radix-accordion" → "radix-accordion"; "primitives-*" se mantiene
 *  - @/components/animate-ui/<ruta> → @reg/animate-ui/<item>/<item> (resuelto por el `target` de cada archivo)
 *  - helpers (lib-*, hooks-*, primitives-animate-slot) → copiados como archivos locales ./x en cada item
 *    que los usa (los items quedan autocontenidos y no aparecen como "componentes" vacíos en el libro)
 *  - @/lib/utils → @reg/lib/utils · @base-ui-components/react → @base-ui/react · next/image → <img>
 *  - react-use-measure → hook local · tipos de embla-carousel → derivados de embla-carousel-react
 *  - demo-<name>: export default con los valores de meta.demoProps del registry como defaults
 *  - paquete npm no instalado (shiki, @headlessui/react, @floating-ui/react) → se salta el item
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput, PropField } from '../../src/schema'
import { detectExportName, detectProps, registryCssToTailwind } from './shadcn-registry'

const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const LIB = 'animate-ui'
const OUT = join(REG_ROOT, 'items', LIB)
const BASE = 'https://animate-ui.com/r'
const REPO = 'imskyleen/animate-ui'
const TREE_PREFIX = 'apps/v1/apps/www/public/r/'
const args = process.argv.slice(2)
const FORCE = args.includes('--force')
const ONLY = (() => {
  const i = args.indexOf('--only')
  return i >= 0 ? new Set(args[i + 1]!.split(',')) : null
})()

const LICENSE = {
  license: 'MIT + Commons Clause',
  licenseKind: 'restricted' as const,
  repo: 'https://github.com/imskyleen/animate-ui',
  author: 'Elliot Sutton (imskyleen)',
  attribution: 'Animate UI (Elliot Sutton) — MIT + Commons Clause: no vender ni redistribuir los componentes en su forma original',
}

type RegFile = { path: string; content?: string; target?: string }
type DemoProp = { value?: unknown; min?: number; max?: number; step?: number; options?: Record<string, string | number> }
type RegItem = {
  name: string
  title?: string
  description?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RegFile[]
  cssVars?: { theme?: Record<string, string> }
  css?: Record<string, unknown>
  meta?: { demoProps?: Record<string, Record<string, DemoProp>> }
}

const pkg = JSON.parse(readFileSync(join(REG_ROOT, 'package.json'), 'utf8'))
const INSTALLED = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})])
const pkgName = (spec: string) => (spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]!)

const isHelper = (n: string) => n.startsWith('lib-') || n.startsWith('hooks-') || n === 'primitives-animate-slot'
const ourName = (n: string) => n.replace(/^components-/, '')

// ---------------------------------------------------------------------------------------------
const SHIMS: Record<string, { file: string; content: string }> = {
  '@/hooks/use-mobile': {
    file: 'use-mobile.ts',
    content: `/** Hook useIsMobile (equivalente al de shadcn/ui). Generado por el importer de tgh. */
import * as React from 'react'

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)
  React.useEffect(() => {
    const mql = window.matchMedia(\`(max-width: \${MOBILE_BREAKPOINT - 1}px)\`)
    const onChange = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    mql.addEventListener('change', onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener('change', onChange)
  }, [])
  return !!isMobile
}
`,
  },
  'react-use-measure': {
    file: 'use-measure.ts',
    content: `/** Sustituto mínimo de react-use-measure (ResizeObserver). Generado por el importer de tgh. */
import { useCallback, useEffect, useRef, useState } from 'react'

export type RectReadOnly = { x: number; y: number; width: number; height: number; top: number; right: number; bottom: number; left: number }
const EMPTY: RectReadOnly = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 }

export default function useMeasure(): [(el: HTMLElement | SVGElement | null) => void, RectReadOnly] {
  const [bounds, setBounds] = useState<RectReadOnly>(EMPTY)
  const ro = useRef<ResizeObserver | null>(null)
  const ref = useCallback((el: HTMLElement | SVGElement | null) => {
    ro.current?.disconnect()
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      setBounds({ x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left })
    }
    ro.current = new ResizeObserver(read)
    ro.current.observe(el)
    read()
  }, [])
  useEffect(() => () => ro.current?.disconnect(), [])
  return [ref, bounds]
}
`,
  },
}

const NEXT_IMAGE_SHIM = (alias: string) => `
/** Sustituto de next/image: <img> nativo (descarta props exclusivas de Next). */
const ${alias} = ({ fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, style, ...props }: __ImgProps<'img'> & { fill?: boolean; priority?: boolean; quality?: number; placeholder?: string; blurDataURL?: string; unoptimized?: boolean; loader?: unknown }) => (
  <img {...props} loading={priority ? 'eager' : props.loading} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...style } : style} />
)
`

type Ctx = {
  /** target sin extensión ("components/animate-ui/primitives/radix/accordion") → nombre de item original */
  targets: Map<string, string>
  helpers: Set<string> // nombres originales de helpers usados (recursivo)
  shims: Set<string>
  itemDeps: Set<string> // nombres nuestros de otros items
  missing: Set<string>
  unresolved: Set<string>
  available: Set<string> // items (originales) disponibles
}

const helperFile = (orig: string) =>
  orig === 'primitives-animate-slot' ? 'slot' : orig.replace(/^lib-/, '').replace(/^hooks-/, '')

function insertAfterImports(code: string, chunk: string): string {
  const lines = code.split('\n')
  let last = -1
  let inImport = false
  lines.forEach((l, i) => {
    if (/^import\s/.test(l)) inImport = true
    if (inImport && (/from\s+['"][^'"]+['"];?\s*$/.test(l) || /^import\s+['"][^'"]+['"];?\s*$/.test(l))) {
      last = i
      inImport = false
    }
  })
  lines.splice(last + 1, 0, chunk)
  return lines.join('\n')
}

function rewrite(code: string, ctx: Ctx, opts: { inHelper?: boolean } = {}): string {
  let out = code
  // next/image (Image o NextImage)
  const img = out.match(/import\s+(\w+)\s+from\s+['"]next\/image['"];?\n/)
  if (img) {
    out = out.replace(img[0], '')
    out = `import type { ComponentProps as __ImgProps } from 'react';\n` + insertAfterImports(out, NEXT_IMAGE_SHIM(img[1]!))
  }
  // tipos de embla-carousel (paquete core no resoluble directamente)
  out = out.replace(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]embla-carousel['"];?/, (_m, names: string) => {
    const want = names.split(',').map((s) => s.trim().replace(/^type\s+/, '')).filter(Boolean)
    const defs: string[] = ["import type { UseEmblaCarouselType } from 'embla-carousel-react';"]
    if (want.includes('EmblaCarouselType')) defs.push('type EmblaCarouselType = NonNullable<UseEmblaCarouselType[1]>;')
    if (want.includes('EmblaOptionsType')) defs.push("type EmblaOptionsType = NonNullable<Parameters<typeof import('embla-carousel-react').default>[0]>;")
    return defs.join('\n')
  })
  out = out.replace(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g, (_m, pre: string, q: string, spec: string) => {
    let s = spec
    if (SHIMS[spec]) {
      ctx.shims.add(spec)
      s = './' + SHIMS[spec].file.replace(/\.\w+$/, '')
    } else if (spec === '@/lib/utils') s = '@reg/lib/utils'
    else if (spec.startsWith('@/components/ui/')) {
      // componente base de shadcn (lo mantiene otro importer)
      const n = basename(spec)
      if (!existsSync(join(REG_ROOT, 'items', 'shadcn', n, `${n}.tsx`))) ctx.unresolved.add(spec)
      s = `@reg/shadcn/${n}/${n}`
    }
    else if (spec.startsWith('@/')) {
      const target = spec.slice(2)
      const orig = ctx.targets.get(target)
      if (!orig) ctx.unresolved.add(spec)
      else if (isHelper(orig)) {
        ctx.helpers.add(orig)
        s = `./${helperFile(orig)}`
      } else if (!ctx.available.has(orig)) ctx.unresolved.add(`${spec} (${orig} no importado)`)
      else {
        const n = ourName(orig)
        ctx.itemDeps.add(n)
        s = `@reg/${LIB}/${n}/${n}`
      }
    } else if (spec.startsWith('@base-ui-components/react')) s = spec.replace('@base-ui-components/react', '@base-ui/react')
    else if (!spec.startsWith('.')) {
      const p = pkgName(spec)
      if (!INSTALLED.has(p) && p !== 'react' && p !== 'react-dom') ctx.missing.add(p)
    }
    void opts
    return `${pre}${q}${s}${q}`
  })
  return out
}

// ---------------------------------------------------------------------------------------------
function categorize(n: string): Category[] {
  const rules: [RegExp, Category[]][] = [
    [/backgrounds-/, ['background']],
    [/theme-toggler/, ['toggle', 'button']],
    [/buttons-|share-button/, ['button']],
    [/texts-/, ['text-animation']],
    [/accordion|collapsible|disclosure/, ['faq', 'list']],
    [/alert-dialog|dialog|sheet/, ['dialog']],
    [/checkbox/, ['input', 'form']],
    [/radio/, ['input', 'form']],
    [/switch/, ['toggle', 'input']],
    [/toggle/, ['toggle']],
    [/tabs/, ['tabs']],
    [/tooltip|hover-card|preview-card|preview-link-card|popover/, ['dialog', 'effect']],
    [/dropdown-menu|-menu$|context-menu|radial-menu|radial-nav/, ['menu', 'navigation']],
    [/sidebar|management-bar|page-transition/, ['navigation', 'layout']],
    [/progress/, ['feedback', 'loader']],
    [/files/, ['list']],
    [/avatar/, ['avatar']],
    [/cursor/, ['cursor']],
    [/carousel/, ['carousel']],
    [/notification|todolist|pin-list|pinned-list/, ['list', 'feedback']],
    [/flip-card/, ['card']],
    [/scroll-progress/, ['scroll', 'feedback']],
    [/motion-grid/, ['loader', 'effect']],
    [/spring/, ['effect']],
    [/github-stars/, ['button', 'badge']],
    [/radial-intro/, ['effect', 'avatar']],
    [/effects-/, ['effect']],
  ]
  for (const [re, c] of rules) if (re.test(n)) return c
  return ['misc']
}
const FILL = (n: string) => /backgrounds-|page-transition|sidebar|scroll-progress/.test(n)

function titleFor(orig: string, reg: RegItem): string {
  const base = reg.title ?? ourName(orig).replace(/-/g, ' ')
  const flavor = orig.match(/-(radix|base|headless)-/)?.[1]
  const prim = orig.startsWith('primitives-')
  const tags = [flavor && { radix: 'Radix', base: 'Base UI', headless: 'Headless UI' }[flavor], prim && 'primitivo'].filter(Boolean)
  return tags.length ? `${base} (${tags.join(', ')})` : base
}

/** Convierte meta.demoProps de un componente en campos editables. */
function demoPropToField(key: string, p: DemoProp): PropField | null {
  const label = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
  if (p.options && Object.keys(p.options).length) {
    const vals = Object.values(p.options) as unknown[]
    if (vals.every((v) => typeof v === 'boolean')) return { type: 'boolean', label, ...(typeof p.value === 'boolean' ? { default: p.value } : {}) }
    if (!vals.every((v) => typeof v === 'string' || typeof v === 'number')) return null // opciones mixtas (true | 'x'): no representables
  }
  if (p.options && Object.keys(p.options).length)
    return { type: 'select', label, options: Object.values(p.options).map((v) => (typeof v === 'number' ? { label: String(v), value: v } : v)), ...(p.value !== undefined ? { default: p.value as string } : {}) }
  if (typeof p.value === 'number') return { type: 'number', label, default: p.value, ...(p.min !== undefined ? { min: p.min } : {}), ...(p.max !== undefined ? { max: p.max } : {}), ...(p.step !== undefined ? { step: p.step } : {}) }
  if (typeof p.value === 'boolean') return { type: 'boolean', label, default: p.value }
  if (typeof p.value === 'string') return { type: /color|colour/i.test(key) || /^#|^rgb|^hsl/.test(p.value) ? 'color' : 'text', label, default: p.value }
  return null
}

// ---------------------------------------------------------------------------------------------
async function fetchItem(name: string): Promise<RegItem | null> {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`${BASE}/${name}.json`, { headers: { 'user-agent': 'tgh-registry-importer', accept: 'application/json' } })
      if (r.status === 404) return null
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return (await r.json()) as RegItem
    } catch (e) {
      if (i === 2) throw e
      await new Promise((res) => setTimeout(res, 600 * (i + 1)))
    }
  }
  return null
}
async function pool<T>(xs: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < xs.length) await fn(xs[i++]!)
  }))
}

async function main() {
  const tree = execFileSync('gh', ['api', `repos/${REPO}/git/trees/main?recursive=1`, '--jq', '.tree[].path'], { encoding: 'utf8', maxBuffer: 64 << 20 })
  const all = tree
    .split('\n')
    .filter((p) => p.startsWith(TREE_PREFIX) && p.endsWith('.json'))
    .map((p) => p.slice(TREE_PREFIX.length, -5))
    .filter((n) => n !== 'index' && n !== 'registry' && !n.startsWith('icons-'))
  const base = all.filter((n) => !n.startsWith('demo-'))
  const demos = new Set(all.filter((n) => n.startsWith('demo-')))
  const fetched = new Map<string, RegItem>()
  await pool(base, 12, async (n) => {
    const r = await fetchItem(n)
    if (r) fetched.set(n, r)
  })
  // mapa target → item original
  const targets = new Map<string, string>()
  for (const [n, r] of fetched)
    for (const f of r.files ?? []) if (f.target) targets.set(f.target.replace(/^@?components\//, 'components/').replace(/\.\w+$/, ''), n)

  // 1ª pasada: qué items son importables (resolución transitiva de paquetes faltantes)
  const candidates = [...fetched.keys()].filter((n) => !isHelper(n))
  const blocked = new Map<string, string>()
  const directMissing = (n: string): string[] => {
    const ctx: Ctx = { targets, helpers: new Set(), shims: new Set(), itemDeps: new Set(), missing: new Set(), unresolved: new Set(), available: new Set(fetched.keys()) }
    for (const f of fetched.get(n)!.files ?? []) if (f.content) rewrite(f.content, ctx)
    // helpers transitivos
    for (const h of [...ctx.helpers]) for (const f of fetched.get(h)?.files ?? []) if (f.content) rewrite(f.content, ctx)
    return [...ctx.missing, ...ctx.unresolved]
  }
  for (const n of [...fetched.keys()]) {
    const m = directMissing(n)
    if (m.length) blocked.set(n, m.join(', '))
  }
  // propagar: un item que importa otro bloqueado también queda bloqueado
  for (let changed = true; changed; ) {
    changed = false
    for (const n of fetched.keys()) {
      if (blocked.has(n)) continue
      const ctx: Ctx = { targets, helpers: new Set(), shims: new Set(), itemDeps: new Set(), missing: new Set(), unresolved: new Set(), available: new Set(fetched.keys()) }
      for (const f of fetched.get(n)!.files ?? []) if (f.content) rewrite(f.content, ctx)
      const bad = [...ctx.itemDeps].find((d) => blocked.has(`components-${d}`) || blocked.has(d))
      if (bad) {
        blocked.set(n, `depende de ${bad}`)
        changed = true
      }
    }
  }
  const available = new Set([...fetched.keys()].filter((n) => !blocked.has(n)))
  const report = { imported: [] as string[], existing: [] as string[], skipped: [] as string[], demoDropped: [] as string[] }
  for (const n of candidates) if (blocked.has(n)) report.skipped.push(`${n} (${blocked.get(n)})`)

  await pool(candidates.filter((n) => available.has(n) && (!ONLY || ONLY.has(ourName(n)) || ONLY.has(n))).sort(), 6, async (orig) => {
    const reg = fetched.get(orig)!
    const name = ourName(orig)
    const dir = join(OUT, name)
    if (existsSync(join(dir, 'item.json')) && !FORCE) {
      report.existing.push(name)
      return
    }
    const ctx: Ctx = { targets, helpers: new Set(), shims: new Set(), itemDeps: new Set(), missing: new Set(), unresolved: new Set(), available }
    const files = (reg.files ?? []).filter((f) => f.content != null)
    const out: { fname: string; content: string }[] = files.map((f, i) => ({
      fname: i === 0 ? `${name}.tsx` : basename(f.target ?? f.path),
      content: rewrite(f.content!, ctx),
    }))
    // helpers (recursivo)
    const done = new Set<string>()
    for (let pending = [...ctx.helpers]; pending.length; pending = [...ctx.helpers].filter((h) => !done.has(h))) {
      for (const h of pending) {
        done.add(h)
        const hf = fetched.get(h)?.files?.find((f) => f.content)
        if (hf) out.push({ fname: `${helperFile(h)}.tsx`, content: rewrite(hf.content!, ctx, { inHelper: true }) })
      }
    }
    // demo
    let demo: string | null = null
    let demoProps: Record<string, DemoProp> = {}
    if (demos.has(`demo-${orig}`)) {
      const d = await fetchItem(`demo-${orig}`)
      const df = d?.files?.find((f) => f.content)
      if (df?.content) {
        const dctx: Ctx = { ...ctx, missing: new Set(), unresolved: new Set(), itemDeps: new Set(), helpers: new Set() }
        let code = rewrite(df.content, dctx)
        if (dctx.helpers.size) {
          // la demo usa un helper: lo resuelve el archivo local del item si existe
          for (const h of dctx.helpers) if (!out.some((o) => o.fname === `${helperFile(h)}.tsx`)) dctx.unresolved.add(h)
          code = code.replace(/from\s+(['"])\.\/([^'"]+)\1/g, (m, q: string, f: string) => (out.some((o) => o.fname.replace(/\.\w+$/, '') === f) ? `from ${q}@reg/${LIB}/${name}/${f}${q}` : m))
        }
        if (dctx.missing.size || dctx.unresolved.size) report.demoDropped.push(`${name} (${[...dctx.missing, ...dctx.unresolved].join(', ')})`)
        else {
          for (const x of dctx.itemDeps) ctx.itemDeps.add(x)
          for (const x of dctx.shims) ctx.shims.add(x)
          demoProps = Object.assign({}, ...Object.values(d?.meta?.demoProps ?? {}))
          demo = finalizeDemo(code, demoProps)
        }
      }
    }
    if (ctx.missing.size || ctx.unresolved.size) {
      report.skipped.push(`${name} (${[...ctx.missing, ...ctx.unresolved].join(', ')})`)
      return
    }
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    for (const o of out) writeFileSync(join(dir, o.fname), o.content)
    const shimFiles = [...ctx.shims].map((s) => SHIMS[s]!)
    for (const s of shimFiles) writeFileSync(join(dir, s.file), s.content)
    if (demo) writeFileSync(join(dir, 'demo.tsx'), demo)
    const tw = registryCssToTailwind(reg as never)
    if (tw) writeFileSync(join(dir, 'theme.css'), tw + '\n')

    const main = out[0]!.content
    const exportName = detectExportName(main, name.replace(/^primitives-/, '').replace(/^(radix|base|headless|animate|buttons|texts|effects|backgrounds|community)-/, ''))
    const props: Record<string, PropField> = detectProps(main, exportName)
    // demoProps cuyas claves son props reales del componente → campos editables del canvas
    for (const [k, p] of Object.entries(demoProps)) {
      if (!new RegExp(`\\b${k}\\??\\s*[:=]`).test(main)) continue
      const f = demoPropToField(k, p)
      if (f) props[k] = f
    }
    const allCode = out.map((o) => o.content).join('\n')
    const deps = [...new Set([...allCode.matchAll(/(?:from\s+|import\()['"]((?!\.|@reg\/)[^'"]+)['"]/g)].map((m) => pkgName(m[1]!)))]
      .filter((p) => p !== 'react' && p !== 'react-dom')
      .sort()
    const fill = FILL(orig)
    const item: ItemInput = {
      name,
      title: titleFor(orig, reg),
      description: reg.description ?? '',
      library: LIB,
      categories: categorize(orig),
      tags: ['animate-ui', 'motion', ...(orig.match(/-(radix|base)-/) ? [orig.match(/-(radix|base)-/)![1]!] : []), ...(orig.startsWith('primitives-') ? ['primitivo'] : [])],
      platforms: ['web'],
      runtime: 'react',
      exportName,
      files: [...out.map((o) => o.fname), ...shimFiles.map((s) => s.file)],
      ...(demo ? { demo: 'demo.tsx' } : {}),
      ...(tw ? { tailwindCss: 'theme.css' } : {}),
      dependencies: deps,
      registryDependencies: [...new Set([...(allCode + (demo ?? '')).matchAll(/@reg\/(?!lib\/)([a-z0-9-]+)\/([a-z0-9-]+)\//g)].map((m) => `${m[1]}/${m[2]}`))].filter((d) => d !== `${LIB}/${name}`).sort(),
      props,
      defaultProps: {},
      preview: { height: fill ? 440 : 360, layout: fill ? 'fill' : 'centered', theme: 'both' },
      source: { url: `https://animate-ui.com/docs/${docsPath(orig)}`, ...LICENSE },
      status: 'untested',
      addedAt: new Date().toISOString().slice(0, 10),
    }
    writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
    report.imported.push(name)
  })

  console.log(`Animate UI: ${fetched.size} items del registry v1 (sin íconos)`)
  console.log(`+ importados (${report.imported.length}): ${report.imported.sort().join(', ')}`)
  if (report.existing.length) console.log(`= ya existían (${report.existing.length}) — usar --force para reimportar`)
  if (report.skipped.length) console.log(`- saltados (${report.skipped.length}):\n    ${report.skipped.sort().join('\n    ')}`)
  if (report.demoDropped.length) console.log(`~ demo descartada (${report.demoDropped.length}):\n    ${report.demoDropped.sort().join('\n    ')}`)
}

/** components-radix-accordion → components/radix/accordion · primitives-texts-typing → primitives/texts/typing */
function docsPath(orig: string) {
  const [kind, group, ...rest] = orig.split('-')
  return [kind, group, rest.join('-')].filter(Boolean).join('/')
}

/** La demo del registry exporta un componente con nombre y props sin default: se agrega un export default con meta.demoProps. */
function finalizeDemo(code: string, demoProps: Record<string, DemoProp>): string {
  const defaults = Object.fromEntries(Object.entries(demoProps).filter(([, p]) => p.value !== undefined).map(([k, p]) => [k, p.value]))
  const hasDefault = /export\s+default\s/.test(code)
  let named = code.match(/export\s+default\s+function\s+(\w+)/)?.[1]
  if (hasDefault && named) {
    if (!Object.keys(defaults).length) return code
    code = code.replace(/export\s+default\s+function\s+(\w+)/, 'function $1')
  } else if (!hasDefault) {
    named = code.match(/export\s+(?:const|function)\s+(\w+Demo\w*)/)?.[1] ?? code.match(/export\s+(?:const|function)\s+([A-Z]\w*)/)?.[1]
    if (!named) return code
  } else return code
  return (
    `import type { ComponentProps as __DemoProps } from 'react'\n` +
    code.trimEnd() +
    `\n\n// valores por defecto de los controles de la demo (meta.demoProps del registry de Animate UI)\nconst DEMO_DEFAULTS = ${JSON.stringify(defaults)} as const\n\nexport default function Demo() {\n  return <${named} {...(DEMO_DEFAULTS as unknown as __DemoProps<typeof ${named}>)} />\n}\n`
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
