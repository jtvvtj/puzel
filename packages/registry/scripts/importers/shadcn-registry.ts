/**
 * Importer genérico para cualquier registry compatible con shadcn
 * (https://ui.shadcn.com/schema/registry-item.json): shadcn, Magic UI, React Bits, Aceternity,
 * Motion Primitives, Cult UI, coss, Kokonut, etc.
 *
 * Uso programático:
 *   await importRegistryItem({ library: 'magicui', url: 'https://magicui.design/r/shimmer-button.json',
 *     demoUrl: 'https://magicui.design/r/shimmer-button-demo.json', categories: ['button'] })
 *
 * CLI:
 *   tsx scripts/importers/shadcn-registry.ts <library> <itemUrl> [--demo <demoUrl>] [--cat button,card] [--name x] [--force]
 *
 * Qué hace:
 *  - descarga el JSON, escribe los archivos en items/<library>/<name>/
 *  - reescribe imports: "@/lib/utils" | "cn" → "@reg/lib/utils";  "@/components/ui/x" → "@reg/shadcn/x/x";
 *    imports a otros items del mismo registry → "@reg/<library>/<x>/<x>"; hooks → "@reg/lib/hooks/<x>"
 *  - convierte cssVars/css del registry a theme.css (Tailwind v4) → campo tailwindCss
 *  - detecta exportName y props simples (string/number/boolean/union de literales, children → slot)
 *  - crea item.json (status "untested"); NO pisa un item existente salvo --force
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ItemInput, PropField, Category } from '../../src/schema'

const REG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const ITEMS_DIR = join(REG_ROOT, 'items')

type RegistryFile = { path: string; content?: string; type?: string; target?: string }
type RegistryItemJson = {
  name: string
  title?: string
  description?: string
  type?: string
  dependencies?: string[]
  devDependencies?: string[]
  registryDependencies?: string[]
  files?: RegistryFile[]
  cssVars?: { theme?: Record<string, string>; light?: Record<string, string>; dark?: Record<string, string> }
  css?: Record<string, unknown>
  categories?: string[]
}

export type ImportOptions = {
  library: string
  url: string
  demoUrl?: string | null
  name?: string
  title?: string
  description?: string
  categories: Category[]
  tags?: string[]
  platforms?: ('web' | 'mobile')[]
  sourceUrl?: string // página humana del componente
  license?: { license: string; licenseKind: 'permissive' | 'attribution' | 'restricted'; repo?: string; author?: string; attribution?: string }
  preview?: ItemInput['preview']
  force?: boolean
  /** mapea nombres de items del registry (sin prefijo) a ids "<lib>/<name>" de nuestro registry */
  resolveRegistryDep?: (dep: string) => string | null
}

export const kebab = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
const pascal = (s: string) => kebab(s).split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join('')

export async function fetchJson<T>(url: string, tries = 3): Promise<T> {
  let last: unknown
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'puzel-registry-importer', accept: 'application/json' } })
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`)
      return (await r.json()) as T
    } catch (e) {
      last = e
      await new Promise((res) => setTimeout(res, 500 * (i + 1)))
    }
  }
  throw last
}

/**
 * Rutas del árbol de un repo público de GitHub. Usa la API pública (sin `gh` ni login: 60 consultas por hora alcanzan,
 * es una por librería). Así el importer corre en la máquina de cualquier usuario («Descargar librería»).
 */
export async function githubTree(repo: string, ref = 'main'): Promise<string[]> {
  const tree = await fetchJson<{ tree: { path: string; type: string }[]; truncated?: boolean }>(`https://api.github.com/repos/${repo}/git/trees/${ref}?recursive=1`)
  return tree.tree.map((t) => t.path)
}

/** Reescribe specifiers de import al esquema @reg/... */
export function rewriteImports(code: string, library: string, localNames: Set<string>): string {
  return code.replace(/(from\s+|import\s+|import\()(['"])([^'"]+)\2/g, (m, pre: string, q: string, spec: string) => {
    let out = spec
    if (spec === 'cn' || spec === '@/lib/utils' || /^@\/registry\/[^/]+\/lib\/utils$/.test(spec)) out = '@reg/lib/utils'
    else if (/^@\/(registry\/[^/]+\/)?(components\/)?ui\/[^/]+$/.test(spec)) {
      const n = basename(spec)
      out = localNames.has(n) ? `@reg/${library}/${n}/${n}` : `@reg/shadcn/${n}/${n}`
    } else if (/^@\/(registry\/[^/]+\/)?hooks\//.test(spec)) out = `@reg/lib/hooks/${basename(spec)}`
    else if (/^@\/(registry|components)\//.test(spec)) {
      const n = kebab(basename(spec).replace(/\.(t|j)sx?$/, ''))
      out = `@reg/${library}/${n}/${n}`
    }
    return `${pre}${q}${out}${q}`
  })
}

function cssObjToString(obj: Record<string, unknown>, indent = ''): string {
  return Object.entries(obj)
    .map(([k, v]) =>
      v && typeof v === 'object'
        ? `${indent}${k} {\n${cssObjToString(v as Record<string, unknown>, indent + '  ')}\n${indent}}`
        : `${indent}${k}: ${String(v)};`,
    )
    .join('\n')
}

export function registryCssToTailwind(item: RegistryItemJson): string {
  const parts: string[] = []
  const theme = item.cssVars?.theme
  if (theme && Object.keys(theme).length)
    parts.push(`@theme inline {\n${Object.entries(theme).map(([k, v]) => `  --${k.replace(/^--/, '')}: ${v};`).join('\n')}\n}`)
  if (item.css && Object.keys(item.css).length) parts.push(cssObjToString(item.css))
  return parts.join('\n\n')
}

export function detectExportName(code: string, name: string): string {
  const exports = new Set<string>()
  for (const m of code.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g)) exports.add(m[1]!)
  for (const m of code.matchAll(/export\s*\{([^}]+)\}/g))
    for (const part of m[1]!.split(',')) {
      const n = part.trim().split(/\s+as\s+/).pop()?.trim()
      if (n && n !== 'default' && !n.startsWith('type ')) exports.add(n)
    }
  const want = pascal(name)
  if (exports.has(want)) return want
  const comp = [...exports].find((e) => /^[A-Z]/.test(e) && !/Props$|Variants$/.test(e))
  if (comp) return comp
  if (/export\s+default/.test(code)) return 'default'
  return want
}

/** Heurística: lee `interface XProps {...}` / `type XProps = {...}` y extrae campos simples. */
export function detectProps(code: string, exportName: string): Record<string, PropField> {
  const props: Record<string, PropField> = {}
  const re = new RegExp(`(?:interface\\s+${exportName}Props[^{]*|type\\s+${exportName}Props\\s*=\\s*[^{]*)\\{([\\s\\S]*?)\\n\\}`)
  const body = code.match(re)?.[1]
  if (/\bchildren\b/.test(code)) props.children = { type: 'slot', label: 'Contenido' }
  if (!body) return props
  for (const line of body.split('\n')) {
    const m = line.match(/^\s*([a-zA-Z_]\w*)\??\s*:\s*([^;/]+)/)
    if (!m) continue
    const [, key, typeRaw] = m as unknown as [string, string, string]
    const t = typeRaw.trim().replace(/[,;]$/, '')
    if (key === 'className' || key === 'style' || key === 'children') continue
    if (t === 'string') props[key] = /color|colour|bg|background|fill|stroke/i.test(key) ? { type: 'color' } : { type: 'text' }
    else if (t === 'number') props[key] = { type: 'number' }
    else if (t === 'boolean') props[key] = { type: 'boolean' }
    else if (/^(['"][^'"]+['"]\s*\|?\s*)+$/.test(t)) {
      const options = [...t.matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]!)
      if (options.length) props[key] = { type: 'select', options }
    }
  }
  return props
}

export async function importRegistryItem(opts: ImportOptions): Promise<{ id: string; skipped?: boolean }> {
  const reg = await fetchJson<RegistryItemJson>(opts.url)
  const name = opts.name ?? kebab(reg.name)
  const dir = join(ITEMS_DIR, opts.library, name)
  const id = `${opts.library}/${name}`
  if (existsSync(join(dir, 'item.json')) && !opts.force) return { id, skipped: true }
  mkdirSync(dir, { recursive: true })

  const files = (reg.files ?? []).filter((f) => f.content != null)
  if (!files.length) throw new Error(`${opts.url}: sin archivos con contenido`)
  const localNames = new Set(files.map((f) => kebab(basename(f.path).replace(/\.\w+$/, ''))))
  const written: string[] = []
  // archivo principal primero: el que coincide con el nombre, si no el primero
  files.sort((a, b) => Number(kebab(basename(b.path).replace(/\.\w+$/, '')) === name) - Number(kebab(basename(a.path).replace(/\.\w+$/, '')) === name))
  for (const f of files) {
    let fname = basename(f.path)
    if (written.includes(fname)) fname = `${written.length}-${fname}`
    const content = /\.(t|j)sx?$/.test(fname) ? rewriteImports(f.content!, opts.library, localNames) : f.content!
    writeFileSync(join(dir, fname), content)
    written.push(fname)
  }
  const main = readFileSync(join(dir, written[0]!), 'utf8')
  const exportName = detectExportName(main, name)

  let demo: string | undefined
  if (opts.demoUrl) {
    try {
      const d = await fetchJson<RegistryItemJson>(opts.demoUrl)
      const df = d.files?.find((f) => f.content)
      if (df?.content) {
        writeFileSync(join(dir, 'demo.tsx'), rewriteImports(df.content, opts.library, localNames))
        demo = 'demo.tsx'
      }
    } catch {
      /* demo opcional */
    }
  }

  const tw = registryCssToTailwind(reg)
  if (tw) writeFileSync(join(dir, 'theme.css'), tw + '\n')

  const regDeps = (reg.registryDependencies ?? [])
    .map((d) => (opts.resolveRegistryDep ? opts.resolveRegistryDep(d) : defaultResolve(d, opts.library)))
    .filter((d): d is string => !!d)

  const item: ItemInput = {
    name,
    title: opts.title ?? reg.title ?? pascal(name).replace(/([a-z])([A-Z])/g, '$1 $2'),
    description: opts.description ?? reg.description ?? '',
    library: opts.library,
    categories: opts.categories,
    tags: opts.tags ?? [],
    platforms: opts.platforms ?? ['web'],
    runtime: 'react',
    exportName,
    files: written,
    ...(demo ? { demo } : {}),
    ...(tw ? { tailwindCss: 'theme.css' } : {}),
    dependencies: (reg.dependencies ?? []).filter((d) => d !== 'cn'),
    registryDependencies: regDeps,
    props: detectProps(main, exportName),
    defaultProps: {},
    preview: opts.preview ?? { height: 320, layout: 'centered', theme: 'both' },
    source: {
      url: opts.sourceUrl ?? opts.url,
      ...(opts.license?.repo ? { repo: opts.license.repo } : {}),
      license: opts.license?.license ?? 'MIT',
      licenseKind: opts.license?.licenseKind ?? 'permissive',
      ...(opts.license?.author ? { author: opts.license.author } : {}),
      ...(opts.license?.attribution ? { attribution: opts.license.attribution } : {}),
    },
    status: 'untested',
    addedAt: new Date().toISOString().slice(0, 10),
  }
  writeFileSync(join(dir, 'item.json'), JSON.stringify(item, null, 2) + '\n')
  return { id }
}

function defaultResolve(dep: string, library: string): string | null {
  // "button" (shadcn base) | "@magicui/x" | "https://magicui.design/r/x.json" | "utils"
  if (dep === 'utils' || dep === 'cn') return null
  if (/^https?:/.test(dep)) return `${library}/${kebab(basename(dep).replace(/\.json$/, ''))}`
  const m = dep.match(/^@([^/]+)\/(.+)$/)
  if (m) return `${m[1] === 'shadcn' ? 'shadcn' : library}/${kebab(m[2]!)}`
  return `shadcn/${kebab(dep)}`
}

// ---- CLI ----
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [library, url, ...rest] = process.argv.slice(2)
  if (!library || !url) {
    console.error('uso: tsx shadcn-registry.ts <library> <itemUrl> [--demo url] [--cat a,b] [--name n] [--force]')
    process.exit(1)
  }
  const arg = (k: string) => {
    const i = rest.indexOf(k)
    return i >= 0 ? rest[i + 1] : undefined
  }
  importRegistryItem({
    library,
    url,
    demoUrl: arg('--demo'),
    name: arg('--name'),
    categories: ((arg('--cat') ?? 'misc').split(',') as Category[]),
    force: rest.includes('--force'),
  })
    .then((r) => console.log(r.skipped ? `= ${r.id} (ya existe)` : `+ ${r.id}`))
    .catch((e) => {
      console.error(String(e))
      process.exit(1)
    })
}
