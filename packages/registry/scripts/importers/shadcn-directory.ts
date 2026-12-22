/**
 * Importer de registries del directorio oficial de shadcn
 * (https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/directory.json).
 *
 *   tsx scripts/importers/shadcn-directory.ts --lib fancy [--lib diceui ...] [--force] [--only a,b]
 *   tsx scripts/importers/shadcn-directory.ts --all
 *
 * Solo se incluyen registries cuya licencia se verificó leyendo el LICENSE del repo en GitHub
 * (MIT / Apache-2.0). Los items que el servidor entrega solo con licencia de pago (HTTP 401/403)
 * se omiten automáticamente: nunca se vendoriza contenido Pro.
 *
 * Por cada librería:
 *  - lee <registry>.json (índice), elige los items "primarios" (ui/component/block) y sus ejemplos
 *  - el ejemplo `<name>-demo` (o el primero que empiece por `<name>-`) pasa a ser demo.tsx
 *  - opcionalmente, los demás ejemplos se importan como items propios (variantes) — `examplesAsItems`
 *  - reescribe imports: cn/@/lib/utils → @reg/lib/utils · ui base de shadcn → @reg/shadcn/x/x ·
 *    otros items de la librería → @reg/<lib>/<item>/<archivo> · hooks/libs del registry → se copian
 *    dentro de la carpeta del item (./x) · framer-motion → motion/react
 *  - postProcessItem() (more-libs-common): shims de next/*, base shadcn faltante, export nombrado,
 *    deps reales y descarte de items con paquetes npm no instalados
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { baseCacheElegida, carpetaCache } from './cache-privada'
import { fileURLToPath } from 'node:url'
import type { Category, ItemInput } from '../../src/schema'
import { ITEMS_DIR, detectExportName, detectProps, fetchJson } from './shadcn-registry'
import { excluida } from './excluidas'
import { finalizeLibrary, guessCategories, postProcessItem, readItem, writeItem } from './more-libs-common'

// opcional (solo si se pide con PUZEL_IMPORT_CACHE): cache local de JSON descargados, en carpeta privada
const SCRATCH = baseCacheElegida() ? carpetaCache('shadcn-directory') : undefined

type RFile = { path: string; content?: string; type?: string; target?: string }
type RItem = {
  name: string
  type: string
  title?: string
  description?: string
  dependencies?: string[]
  registryDependencies?: string[]
  files?: RFile[]
  categories?: string[]
  category?: string
  subcategory?: string
  cssVars?: Record<string, Record<string, unknown>>
  css?: Record<string, unknown>
}

export type DirLib = {
  slug: string
  title: string
  homepage: string
  repo: string
  license: 'MIT' | 'Apache-2.0' | 'ISC'
  author?: string
  notes?: string
  index: string
  item: (name: string) => string
  /** página humana de un item */
  page?: (name: string) => string
  /** items importables como componente principal */
  primary: (it: RItem) => boolean
  /** ejemplos (no primarios) que se importan como items propios */
  examplesAsItems?: boolean
  /** máximo de variantes por componente (además del demo) */
  maxExamples?: number
  /** nombres de UI propios que NO deben ir a shadcn aunque estén en /ui/ */
  ownUi?: 'all' | 'none'
  /** categorías forzadas por nombre */
  categoryHint?: (it: RItem) => string
  /** nombre del item en nuestro registry */
  rename?: (name: string) => string
  /** reescritura extra del código fuente (antes de las reglas genéricas) */
  rewriteSource?: (code: string, path: string) => string
  preview?: (it: RItem, cats: Category[]) => ItemInput['preview'] | undefined
  /** filtra items descartados a mano (feos, duplicados, sin sentido en preview) */
  skip?: (name: string) => boolean
}

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()
const titleCase = (s: string) => kebab(s).split('-').map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' ')
const stripExt = (p: string) => p.replace(/\.(tsx?|jsx?|css)$/, '')
const fbase = (p: string) => {
  const b = stripExt(posix.basename(p))
  return b === 'index' ? posix.basename(posix.dirname(p)) : b
}
const isCode = (p: string) => /\.(tsx?|jsx?)$/.test(p)

// tokens base de shadcn (no se redefinen globalmente desde theme.css de un item)
const BASE_TOKENS = new Set([
  'radius', 'background', 'foreground', 'card', 'card-foreground', 'popover', 'popover-foreground', 'primary', 'primary-foreground',
  'secondary', 'secondary-foreground', 'muted', 'muted-foreground', 'accent', 'accent-foreground', 'destructive', 'border', 'input', 'ring',
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'sidebar', 'sidebar-foreground', 'sidebar-primary', 'sidebar-primary-foreground',
  'sidebar-accent', 'sidebar-accent-foreground', 'sidebar-border', 'sidebar-ring',
])

function cssObj(obj: Record<string, unknown>, indent = ''): string {
  return Object.entries(obj)
    .map(([k, v]) =>
      v && typeof v === 'object'
        ? `${indent}${k} {\n${cssObj(v as Record<string, unknown>, indent + '  ')}\n${indent}}`
        : `${indent}${k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}: ${String(v)};`,
    )
    .join('\n')
}

/** cssVars/css de un registry item → CSS Tailwind v4 (sin pisar tokens base de shadcn). */
function themeCss(it: RItem): string {
  const parts: string[] = []
  const cv = it.cssVars ?? {}
  const theme = cv.theme as Record<string, string> | undefined
  const light = (cv.light ?? {}) as Record<string, string>
  const dark = (cv.dark ?? {}) as Record<string, string>
  const newKeys = [...new Set([...Object.keys(light), ...Object.keys(dark)])].map((k) => k.replace(/^--/, '')).filter((k) => !BASE_TOKENS.has(k))
  const themeLines = Object.entries(theme ?? {}).map(([k, v]) => `  --${k.replace(/^--/, '')}: ${v};`)
  for (const k of newKeys) if (!/^(font|radius|shadow|spacing|tracking)/.test(k)) themeLines.push(`  --color-${k}: var(--${k});`)
  if (themeLines.length) parts.push(`@theme inline {\n${themeLines.join('\n')}\n}`)
  const vars = (o: Record<string, string>) => newKeys.filter((k) => o[k] ?? o[`--${k}`]).map((k) => `  --${k}: ${o[k] ?? o[`--${k}`]};`).join('\n')
  if (newKeys.length) {
    const l = vars(light)
    const d = vars(dark)
    if (l) parts.push(`:root {\n${l}\n}`)
    if (d) parts.push(`.dark {\n${d}\n}`)
  }
  for (const [k, v] of Object.entries(cv)) if (!['theme', 'light', 'dark'].includes(k) && v && typeof v === 'object') parts.push(cssObj({ [k]: v }))
  if (it.css && Object.keys(it.css).length) {
    // `@layer base` con selectores globales (body, *) se descarta: afectaría a todo el Studio
    const css = Object.fromEntries(Object.entries(it.css).filter(([k]) => !/^@layer base$|^@import|^@plugin/.test(k)))
    if (Object.keys(css).length) parts.push(cssObj(css))
  }
  return parts.join('\n\n')
}

async function pool<T, R>(xs: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length)
  let i = 0
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < xs.length) {
        const k = i++
        out[k] = await fn(xs[k]!)
      }
    }),
  )
  return out
}

const pascalCase = (s: string) => kebab(s).split('-').map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w)).join('')
const DEBOUNCE = `const debounce = <A extends unknown[]>(fn: (...a: A) => void, ms = 0) => {
  let t: ReturnType<typeof setTimeout> | undefined
  const d = (...a: A) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...a), ms)
  }
  d.cancel = () => clearTimeout(t)
  return d
}`
const THROTTLE = `const throttle = <A extends unknown[]>(fn: (...a: A) => void, ms = 0) => {
  let last = 0
  return (...a: A) => {
    const now = Date.now()
    if (now - last >= ms) (last = now), fn(...a)
  }
}`

/** Reescrituras comunes a todas las librerías: paquetes no instalados con equivalente trivial. */
export function commonRewrite(code: string): string {
  // lodash debounce/throttle → helpers inline
  code = code.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]lodash(?:-es)?['"];?\s*$/m, (m, names: string) => {
    const ns = names.split(',').map((x) => x.trim())
    if (!ns.every((n) => n === 'debounce' || n === 'throttle')) return m
    return ns.map((n) => (n === 'debounce' ? DEBOUNCE : THROTTLE)).join('\n')
  })
  code = code.replace(/^import\s+(debounce|throttle)\s+from\s*['"]lodash(?:\.|\/)(?:debounce|throttle)['"];?\s*$/m, (_m, n: string) => (n === 'debounce' ? DEBOUNCE : THROTTLE))
  // uuid v4 → crypto.randomUUID
  code = code.replace(/^import\s*\{\s*v4\s+as\s+(\w+)\s*\}\s*from\s*['"]uuid['"];?\s*$/m, 'const $1 = () => crypto.randomUUID()')
  code = code.replace(/^import\s*\{\s*v4\s*\}\s*from\s*['"]uuid['"];?\s*$/m, 'const v4 = () => crypto.randomUUID()')
  // @radix-ui/react-x → radix-ui (paquete unificado instalado)
  code = code.replace(/import\s+\*\s+as\s+(\w+)\s+from\s+['"]@radix-ui\/react-([\w-]+)['"]/g, (_m, alias: string, pkg: string) => `import { ${pascalCase(pkg)} as ${alias} } from "radix-ui"`)
  // IconPlaceholder (Dice UI, agnóstico de librería de íconos) → ícono de lucide-react
  if (/IconPlaceholder/.test(code)) {
    const used = new Set<string>()
    code = code.replace(/<IconPlaceholder\b([^>]*?)\/>/gs, (m, attrs: string) => {
      const lucide = attrs.match(/\blucide=["']([\w]+)["']/)?.[1]
      if (!lucide) return m
      const comp = lucide.endsWith('Icon') ? lucide : `${lucide}Icon`
      used.add(comp)
      const rest = attrs.replace(/\s*\b(lucide|tabler|hugeicons|phosphor|remixicon)=["'][^"']*["']/g, '')
      return `<${comp}${rest}/>`
    })
    if (!/<IconPlaceholder\b/.test(code)) {
      code = code.replace(/^import\s*\{\s*IconPlaceholder\s*\}\s*from\s*['"][^'"]+['"];?\s*\n/m, '')
      if (used.size) code = `import { ${[...used].sort().join(', ')} } from "lucide-react";\n` + code
    }
  }
  return code
}

export class LibImporter {
  byName = new Map<string, RItem>()
  full = new Map<string, RItem | null>()
  hookLib = new Set<string>()
  /** basename de archivo → item que lo contiene (solo items importables) */
  fileOwner = new Map<string, string>()
  primaries = new Set<string>()
  /** archivos .css de cualquier item descargado (8bitcn retro.css, etc.) */
  cssFiles = new Map<string, string>()
  ourName = new Map<string, string>()
  constructor(public cfg: DirLib) {}

  cachePath(name: string) {
    return SCRATCH ? join(SCRATCH, this.cfg.slug, `${name.replace(/[^\w.-]/g, '_')}.json`) : null
  }
  async get(name: string): Promise<RItem | null> {
    if (this.full.has(name)) return this.full.get(name)!
    const cp = this.cachePath(name)
    let j: RItem | null = null
    if (cp && existsSync(cp)) j = JSON.parse(readFileSync(cp, 'utf8'))
    else {
      const meta = this.byName.get(name)
      if (meta?.files?.every((f) => f.content != null) && meta.files.length) j = meta
      else
        try {
          j = await fetchJson<RItem>(this.cfg.item(name), 2)
        } catch (e) {
          console.warn(`  ! ${this.cfg.slug}/${name}: ${String(e).slice(0, 120)}`)
          j = null
        }
      if (cp && j) mkdirSync(join(SCRATCH!, this.cfg.slug), { recursive: true }), writeFileSync(cp, JSON.stringify(j))
    }
    this.full.set(name, j)
    return j
  }

  /** Reescribe imports del archivo `path` (ruta original) de un item. */
  rewrite(code: string, path: string, local: Map<string, string>, extra: Map<string, RItem>): string {
    if (this.cfg.rewriteSource) code = this.cfg.rewriteSource(code, path)
    code = commonRewrite(code)
    return code.replace(/(from\s+|import\s+|import\(\s*)(['"])([^'"]+)\2/g, (_m, pre: string, q: string, spec: string) => {
      return `${pre}${q}${this.resolve(spec, path, local, extra)}${q}`
    })
  }

  resolve(spec: string, path: string, local: Map<string, string>, extra: Map<string, RItem>): string {
    if (spec === 'cn' || /(^|\/)lib\/utils$/.test(spec) || spec === '@/utils') return '@reg/lib/utils'
    if (spec === 'framer-motion') return 'motion/react'
    if (spec.startsWith('framer-motion/')) return 'motion/react'
    const isRel = spec.startsWith('.')
    const isAlias = spec.startsWith('@/') || spec.startsWith('~/') || spec.startsWith('@repo/') || /^@[\w-]+\/(registry|components|ui|hooks|lib)\//.test(spec)
    if (!isRel && !isAlias) return spec
    if (/\.css$/.test(spec)) {
      const cb = posix.basename(spec)
      if (!local.has(`css:${cb}`) && this.cssFiles.has(cb)) extra.set(`css:${cb}`, { name: cb, type: 'registry:file', files: [{ path: cb, content: this.cssFiles.get(cb)! }] })
      return `./${cb}`
    }
    let target = spec
    if (isRel) target = posix.normalize(posix.join(posix.dirname(path), spec))
    const b = fbase(target)
    const bk = kebab(b)
    if (local.has(target) || local.has(stripExt(target))) return `./${local.get(target) ?? local.get(stripExt(target))}`
    if (local.has(`#${b}`)) return `./${local.get(`#${b}`)}`
    // hook/lib del registry → copiar al item
    const hl = [...this.hookLib].find((n) => n === bk || n === b || this.byName.get(n)?.files?.some((f) => fbase(f.path) === b))
    if (hl && /(hooks?|lib|utils?)\//.test(target)) {
      const it = this.full.get(hl)
      if (it) {
        extra.set(hl, it)
        return `./${b}`
      }
    }
    const inUi = /(^|\/)ui\//.test(target)
    const ownsUi = this.cfg.ownUi === 'all' ? this.primaries.has(bk) : false
    if (inUi && !ownsUi && !this.fileOwnerIsPrimaryUi(b)) return `@reg/shadcn/${bk}/${bk}`
    const owner = this.fileOwner.get(b) ?? (this.primaries.has(bk) ? bk : undefined)
    if (owner) {
      const mainB = this.byName.get(owner)?.files?.find((f) => isCode(f.path))
      const file = mainB && fbase(mainB.path) === b ? (this.ourName.get(owner) ?? owner) : b
      return `@reg/${this.cfg.slug}/${this.ourName.get(owner) ?? owner}/${file}`
    }
    if (hl) {
      const it = this.full.get(hl)
      if (it) {
        extra.set(hl, it)
        return `./${b}`
      }
    }
    return spec
  }
  fileOwnerIsPrimaryUi(b: string) {
    if (this.cfg.ownUi !== 'all') return false
    const o = this.fileOwner.get(b)
    return !!o && this.primaries.has(o)
  }

  /** Escribe los archivos de un registry item en dir (aplanados). Devuelve los nombres escritos. */
  writeFiles(it: RItem, dir: string, mainName: string, asDemo = false): string[] {
    const files = (it.files ?? []).filter((f) => f.content != null)
    const local = new Map<string, string>()
    const used = new Set<string>()
    const plan = files.map((f, i) => {
      let b = fbase(f.path)
      const ext = (f.path.match(/\.(tsx?|jsx?|css)$/)?.[0] ?? '.tsx')
      if (i === 0 && isCode(f.path)) b = asDemo ? 'demo' : mainName
      while (used.has(b + ext)) b = `${b}-x`
      used.add(b + ext)
      local.set(stripExt(f.path), b)
      local.set(f.path, b)
      local.set(`#${fbase(f.path)}`, b)
      if (/\.css$/.test(f.path)) local.set(`css:${posix.basename(f.path)}`, b)
      return { f, file: b + ext, base: b }
    })
    // archivo principal: el que coincide con el nombre del item
    const extra = new Map<string, RItem>()
    const out: string[] = []
    for (const p of plan) {
      const content = isCode(p.f.path) ? this.rewrite(p.f.content!, p.f.path, local, extra) : p.f.content!
      writeFileSync(join(dir, p.file), content)
      out.push(p.file)
    }
    // hooks/libs copiados (transitivo)
    const done = new Set<string>()
    for (let g = 0; g < 6; g++) {
      const pend = [...extra.entries()].filter(([n]) => !done.has(n))
      if (!pend.length) break
      for (const [n, h] of pend) {
        done.add(n)
        for (const f of h.files ?? []) {
          if (f.content == null) continue
          const file = posix.basename(f.path).replace(/^index\./, `${fbase(f.path)}.`)
          if (existsSync(join(dir, file))) continue
          local.set(stripExt(f.path), stripExt(file))
          writeFileSync(join(dir, file), isCode(f.path) ? this.rewrite(f.content, f.path, local, extra) : f.content)
          out.push(file)
        }
      }
    }
    return out
  }

  async run(opts: { force?: boolean; only?: string[] }) {
    const { cfg } = this
    const idx = await fetchJson<{ items: RItem[] }>(cfg.index)
    for (const it of idx.items) this.byName.set(it.name, it)
    for (const it of idx.items) if (it.type === 'registry:hook' || it.type === 'registry:lib') if (!/^(utils|cn)$/.test(it.name)) this.hookLib.add(it.name)
    const prim = idx.items.filter((it) => cfg.primary(it) && !this.hookLib.has(it.name) && !(cfg.skip?.(it.name)) && !excluida(cfg.slug, kebab(cfg.rename ? cfg.rename(it.name) : it.name)))
    for (const p of prim) {
      this.primaries.add(p.name)
      this.ourName.set(p.name, kebab(cfg.rename ? cfg.rename(p.name) : p.name))
      for (const f of p.files ?? []) if (isCode(f.path)) if (!this.fileOwner.has(fbase(f.path))) this.fileOwner.set(fbase(f.path), p.name)
    }
    // ejemplos → primario por prefijo más largo
    const sorted = [...this.primaries].sort((a, b) => b.length - a.length)
    const examples = new Map<string, string[]>()
    for (const it of idx.items) {
      if (this.primaries.has(it.name) || this.hookLib.has(it.name)) continue
      if (!/registry:(example|block|component|page|item)/.test(it.type)) continue
      const owner = sorted.find((p) => it.name === `${p}-demo` || it.name.startsWith(`${p}-`))
      if (owner) examples.set(owner, [...(examples.get(owner) ?? []), it.name])
    }
    const demoOf = new Map<string, string>()
    for (const [p, xs] of examples) {
      const d = xs.find((x) => x === `${p}-demo`) ?? xs.find((x) => /-demo$/.test(x)) ?? xs[0]!
      demoOf.set(p, d)
    }
    // descargar todo lo necesario
    const need = new Set<string>([...this.primaries, ...demoOf.values(), ...this.hookLib])
    if (cfg.examplesAsItems) for (const [p, xs] of examples) for (const x of xs.filter((x) => x !== demoOf.get(p)).slice(0, cfg.maxExamples ?? 99)) need.add(x)
    await pool([...need], 12, (n) => this.get(n))
    // hooks/libs que no están en el índice pero sí como registryDependencies (@scope/x o URL)
    const extraNames = new Set<string>()
    for (const it of this.full.values())
      for (const d of it?.registryDependencies ?? []) {
        const n = d.match(/^@[\w-]+\/([\w-]+)$/)?.[1] ?? d.match(/\/r\/(?:[\w-]+\/)?([\w-]+)\.json$/)?.[1]
        if (n && !this.byName.has(n) && !this.full.has(n)) extraNames.add(n)
      }
    for (const it of this.full.values())
      for (const f of it?.files ?? []) for (const m of (f.content ?? '').matchAll(/['"]@\/[^'"]*\/(?:hooks|lib)\/([\w-]+)['"]/g)) if (!this.byName.has(m[1]!) && !this.full.has(m[1]!) && m[1] !== 'utils') extraNames.add(m[1]!)
    for (let round = 0; round < 3 && extraNames.size; round++) {
      const batch = [...extraNames]
      extraNames.clear()
      const got = await pool(batch, 12, (n) => this.get(n))
      got.forEach((it, i) => {
        if (!it) return
        if (it.type === 'registry:hook' || it.type === 'registry:lib') {
          this.hookLib.add(batch[i]!)
          this.byName.set(batch[i]!, it)
          for (const d of it.registryDependencies ?? []) {
            const n = d.match(/^@[\w-]+\/([\w-]+)$/)?.[1]
            if (n && !this.full.has(n)) extraNames.add(n)
          }
        }
      })
    }
    for (const it of this.full.values()) for (const f of it?.files ?? []) if (f.content && /\.css$/.test(f.path)) this.cssFiles.set(posix.basename(f.path), f.content)

    const today = new Date().toISOString().slice(0, 10)
    const libDir = join(ITEMS_DIR, cfg.slug)
    mkdirSync(libDir, { recursive: true })
    const written: string[] = []
    const dropped: string[] = []

    const writeOne = async (srcName: string, ourName: string, parent: string | null) => {
      if (opts.only && !opts.only.includes(ourName) && !opts.only.includes(srcName)) return
      const it = this.full.get(srcName)
      if (!it || !it.files?.some((f) => f.content && isCode(f.path))) return
      const dir = join(libDir, ourName)
      if (existsSync(join(dir, 'item.json')) && !opts.force) return
      rmSync(dir, { recursive: true, force: true })
      mkdirSync(dir, { recursive: true })
      // archivo principal primero (el que coincide con el nombre)
      it.files.sort((a, b) => Number(fbase(b.path) === srcName) - Number(fbase(a.path) === srcName))
      it.files.sort((a, b) => Number(isCode(b.path)) - Number(isCode(a.path)))
      const files = this.writeFiles(it, dir, ourName)
      let demo: string | undefined
      if (!parent && demoOf.has(srcName)) {
        const d = this.full.get(demoOf.get(srcName)!)
        if (d?.files?.some((f) => f.content && isCode(f.path))) {
          d.files.sort((a, b) => Number(isCode(b.path)) - Number(isCode(a.path)))
          const df = this.writeFiles({ ...d, files: d.files }, dir, 'demo', true)
          if (df.includes('demo.tsx')) demo = 'demo.tsx'
          else if (df[0]) {
            const c = readFileSync(join(dir, df[0]), 'utf8')
            writeFileSync(join(dir, 'demo.tsx'), c)
            rmSync(join(dir, df[0]))
            demo = 'demo.tsx'
          }
        }
      }
      const main = readFileSync(join(dir, files[0]!), 'utf8')
      const exportName = detectExportName(main, ourName)
      const tw = themeCss(it)
      if (tw) writeFileSync(join(dir, 'theme.css'), tw + '\n')
      const parentIt = parent ? this.byName.get(parent) : undefined
      const hint = [cfg.categoryHint?.(it) ?? '', it.category ?? '', it.subcategory ?? '', ...(it.categories ?? []), parentIt ? parent! : ''].join(' ')
      const cats = guessCategories(parent ?? srcName, `${it.title ?? ''} ${it.description ?? ''}`, hint)
      const fill = cats.includes('background') || cats.includes('hero') || /hero|background|screensaver|trail|wallpaper/.test(srcName)
      const preview = cfg.preview?.(it, cats) ?? (fill ? { height: 420, layout: 'fill' as const, theme: 'both' as const } : { height: 340, layout: 'centered' as const, theme: 'both' as const })
      const desc = it.description && !/^an? (ui |block |registry |)?(component|block|ui|item)\.?$/i.test(it.description.trim()) ? it.description : ''
      const item: ItemInput = {
        name: ourName,
        title: it.title && it.title !== it.name && !/^[a-z0-9-]+$/.test(it.title) ? it.title : titleCase(ourName),
        description: desc || (parent ? `Variante de ${titleCase(this.ourName.get(parent) ?? parent)} (${cfg.title}).` : `Componente ${titleCase(ourName)} de ${cfg.title}.`),
        library: cfg.slug,
        categories: cats,
        tags: [...new Set([...(it.categories ?? []), ...(it.subcategory ? [it.subcategory] : []), ...(parent ? ['variante'] : [])])].slice(0, 6),
        platforms: ['web'],
        runtime: 'react',
        exportName,
        files: files.filter((f) => isCode(f)),
        ...(demo ? { demo } : {}),
        ...(tw ? { tailwindCss: 'theme.css' } : {}),
        dependencies: [],
        registryDependencies: [],
        props: parent ? {} : detectProps(main, exportName),
        defaultProps: {},
        preview,
        source: {
          url: cfg.page ? cfg.page(parent ?? srcName) : cfg.item(srcName),
          repo: cfg.repo,
          license: cfg.license,
          licenseKind: 'permissive',
          ...(cfg.author ? { author: cfg.author } : {}),
        },
        status: 'untested',
        addedAt: today,
      }
      writeItem(dir, item)
      const r = await postProcessItem(dir)
      if (!r.ok) {
        rmSync(dir, { recursive: true, force: true })
        dropped.push(`${ourName}: ${r.reason}`)
        return
      }
      // postProcessItem lista también CSS? solo código; los .css locales se importan desde el código
      const fixed = readItem(dir)
      if (fixed.demo && fixed.files.includes(fixed.demo)) fixed.files = fixed.files.filter((f) => f !== fixed.demo)
      writeItem(dir, fixed)
      written.push(ourName)
    }

    for (const p of this.primaries) await writeOne(p, this.ourName.get(p)!, null)
    if (cfg.examplesAsItems)
      for (const [p, xs] of examples)
        for (const x of xs.filter((x) => x !== demoOf.get(p)).slice(0, cfg.maxExamples ?? 99)) {
          const nm = kebab((cfg.rename ? cfg.rename(x) : x).replace(/-demo$/, ''))
          if (this.primaries.has(x) || [...this.ourName.values()].includes(nm)) continue
          await writeOne(x, nm, p)
        }
    finalizeLibrary(cfg.slug, (n, why) => dropped.push(`${n}: ${why}`))
    console.log(`${cfg.slug}: ${written.length} escritos · ${dropped.length} descartados`)
    for (const d of dropped) console.log(`  - ${d}`)
    return { written, dropped }
  }
}

// ---------------- librerías (licencias verificadas en GitHub) ----------------
export const LIBS: DirLib[] = [
  {
    slug: 'fancy',
    title: 'Fancy Components',
    homepage: 'https://www.fancycomponents.dev',
    repo: 'https://github.com/danielpetho/fancy',
    license: 'MIT',
    author: 'Daniel Petho',
    index: 'https://www.fancycomponents.dev/r/registry.json',
    item: (n) => `https://www.fancycomponents.dev/r/${n}.json`,
    page: (n) => `https://www.fancycomponents.dev/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
    examplesAsItems: true,
    maxExamples: 3,
    ownUi: 'all',
    preview: () => ({ height: 420, layout: 'fill', theme: 'both' }),
  },
  {
    slug: 'kibo-ui',
    title: 'Kibo UI',
    homepage: 'https://www.kibo-ui.com',
    repo: 'https://github.com/shadcnblocks/kibo',
    license: 'MIT',
    author: 'Hayden Bleasel',
    index: 'https://www.kibo-ui.com/r/registry.json',
    item: (n) => `https://www.kibo-ui.com/r/${n}.json`,
    page: (n) => `https://www.kibo-ui.com/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
  },
  {
    slug: 'diceui',
    title: 'Dice UI',
    homepage: 'https://www.diceui.com',
    repo: 'https://github.com/sadmann7/diceui',
    license: 'MIT',
    author: 'sadmann7',
    index: 'https://diceui.com/r/registry.json',
    item: (n) => `https://diceui.com/r/default/${n}.json`,
    page: (n) => `https://www.diceui.com/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui' || it.type === 'registry:component',
    examplesAsItems: true,
    maxExamples: 3,
    ownUi: 'all',
  },
  {
    slug: 'lucide-animated',
    title: 'Lucide Animated',
    homepage: 'https://lucide-animated.com',
    repo: 'https://github.com/pqoqubbw/icons',
    license: 'MIT',
    author: 'pqoqubbw',
    index: 'https://lucide-animated.com/r/registry.json',
    item: (n) => `https://lucide-animated.com/r/${n}.json`,
    page: () => 'https://lucide-animated.com',
    primary: (it) => it.type === 'registry:ui',
    categoryHint: () => 'icon',
    preview: () => ({ height: 200, layout: 'centered', theme: 'both' }),
  },
  {
    slug: '8bitcn',
    title: '8bitcn',
    homepage: 'https://www.8bitcn.com',
    repo: 'https://github.com/TheOrcDev/8bitcn-ui',
    license: 'MIT',
    author: 'TheOrcDev',
    index: 'https://www.8bitcn.com/r/registry.json',
    item: (n) => `https://www.8bitcn.com/r/${n}.json`,
    page: (n) => `https://www.8bitcn.com/docs/components/${n}`,
    primary: (it) => it.type === 'registry:component' || it.type === 'registry:block',
    ownUi: 'all',
    rewriteSource: (code) => code.replace(/(['"])@\/components\/ui\/8bit\/([\w-]+)\1/g, '$1@/8bit/$2$1'),
  },
  {
    slug: 'tailark',
    title: 'Tailark',
    homepage: 'https://tailark.com',
    repo: 'https://github.com/tailark/blocks',
    license: 'MIT',
    author: 'Méschac Irung',
    index: 'https://tailark.com/r/registry.json',
    item: (n) => `https://tailark.com/r/${n}.json`,
    page: () => 'https://tailark.com',
    primary: (it) => it.type === 'registry:block',
    ownUi: 'all',
    preview: (it, cats) =>
      /hero|header|footer|feature|pricing|testimonial|cta|stats|team|content|faq|integration|contact|login|sign|logo/.test(it.name) || cats.includes('hero')
        ? { height: 640, layout: 'fill', theme: 'both' }
        : undefined,
  },
  {
    slug: 'reui',
    title: 'ReUI',
    homepage: 'https://reui.io',
    repo: 'https://github.com/keenthemes/reui',
    license: 'MIT',
    author: 'Keenthemes',
    notes: 'Solo los componentes UI gratuitos (MIT). Los patterns/blocks requieren licencia de pago y NO se importan.',
    index: 'https://reui.io/r/registry.json',
    item: (n) => `https://reui.io/r/radix-nova/${n}.json`,
    page: (n) => `https://reui.io/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
    ownUi: 'all',
  },
  {
    slug: 'hextaui',
    title: 'HextaUI',
    homepage: 'https://hextaui.com',
    repo: 'https://github.com/preetsuthar17/hextaui',
    license: 'MIT',
    author: 'Preet Suthar',
    index: 'https://hextaui.com/r/registry.json',
    item: (n) => `https://hextaui.com/r/${n}.json`,
    page: (n) => `https://hextaui.com/docs/components/${n}`,
    primary: (it) => it.type === 'registry:ui',
    examplesAsItems: true,
    maxExamples: 3,
    ownUi: 'all',
  },
  {
    slug: 'uitripled',
    title: 'UI TripleD',
    homepage: 'https://ui.tripled.work',
    repo: 'https://github.com/moumen-soliman/uitripled',
    license: 'MIT',
    author: 'Moumen Soliman',
    index: 'https://ui.tripled.work/r/registry.json',
    item: (n) => `https://ui.tripled.work/r/${n}.json`,
    page: () => 'https://ui.tripled.work',
    primary: (it) => /registry:(component|block)/.test(it.type) && !/-baseui$/.test(it.name),
    rename: (n) => n.replace(/-shadcnui$/, ''),
  },
  {
    slug: 'spectrumui',
    title: 'Spectrum UI',
    homepage: 'https://ui.spectrumhq.in',
    repo: 'https://github.com/arihantcodes/spectrum-ui',
    license: 'Apache-2.0',
    author: 'Arihant Jain',
    index: 'https://ui.spectrumhq.in/r/registry.json',
    item: (n) => `https://ui.spectrumhq.in/r/${n}.json`,
    page: () => 'https://ui.spectrumhq.in',
    primary: (it) => /registry:(component|block)/.test(it.type),
  },
  {
    slug: 'blocks-so',
    title: 'Blocks.so',
    homepage: 'https://blocks.so',
    repo: 'https://github.com/ephraimduncan/blocks',
    license: 'MIT',
    author: 'Ephraim Duncan',
    index: 'https://blocks.so/r/registry.json',
    item: (n) => `https://blocks.so/r/${n}.json`,
    page: () => 'https://blocks.so',
    primary: (it) => it.type === 'registry:block',
    preview: () => ({ height: 560, layout: 'padded', theme: 'both' }),
  },
]

// ---- CLI ----
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2)
  const all = (k: string) => argv.flatMap((a, i) => (a === k && argv[i + 1] ? [argv[i + 1]!] : []))
  const want = argv.includes('--all') ? LIBS.map((l) => l.slug) : all('--lib')
  const only = all('--only').flatMap((s) => s.split(','))
  if (!want.length) {
    console.error(`uso: tsx shadcn-directory.ts --lib <${LIBS.map((l) => l.slug).join('|')}> [--force] [--only a,b] | --all`)
    process.exit(1)
  }
  for (const slug of want) {
    const cfg = LIBS.find((l) => l.slug === slug)
    if (!cfg) {
      console.error(`librería desconocida: ${slug}`)
      continue
    }
    const libDir = join(ITEMS_DIR, slug)
    mkdirSync(libDir, { recursive: true })
    if (!existsSync(join(libDir, 'library.json')))
      writeFileSync(
        join(libDir, 'library.json'),
        JSON.stringify({ library: slug, title: cfg.title, url: cfg.homepage, repo: cfg.repo, license: cfg.license, licenseKind: 'permissive', ...(cfg.notes ? { notes: cfg.notes } : {}) }, null, 2) + '\n',
      )
    await new LibImporter(cfg).run({ force: argv.includes('--force'), only: only.length ? only : undefined })
  }
}
