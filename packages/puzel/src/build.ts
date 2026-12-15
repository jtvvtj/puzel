/**
 * Construye el índice de Puzel desde el manifest del registry (packages/registry/dist/manifest.json).
 * Puro: recibe el manifest y una función para leer archivos, así se prueba sin disco.
 */
import type { LicenseKind, Piece, PuzelIndex, Runtime, Styling } from './types'
import { buildGroups, groupKey } from './groups'

/** Lo mínimo del manifest que usa Puzel (compatible con ManifestEntry del registry). */
export interface ManifestItem {
  id: string
  name: string
  title: string
  description: string
  library: string
  categories: string[]
  tags: string[]
  runtime: 'react' | 'html-css' | 'react-native'
  exportName: string
  files: string[]
  demo?: string | null
  dependencies: string[]
  registryDependencies: string[]
  props: Record<string, { type: string; options?: unknown[]; default?: unknown }>
  defaultProps?: Record<string, unknown>
  source: { license: string; licenseKind: LicenseKind }
  status: string
  dir: string
  css?: string | null
  tailwindCss?: string | null
}
export interface ManifestLibrary {
  library: string
  title: string
  license: string
  licenseKind: LicenseKind
}
export interface Manifest {
  libraries: ManifestLibrary[]
  items: ManifestItem[]
}

const depName = (d: string) => (d.startsWith('@') ? d.split('@').slice(0, 2).join('@') : d.split('@')[0]!)

/** Resumen de una prop: `nombre:tipo`, con opciones para select. */
export function propSummary(name: string, p: { type: string; options?: unknown[] }): string {
  if (p.type === 'select' && Array.isArray(p.options) && p.options.length) {
    const opts = p.options.map((o) => (typeof o === 'object' && o && 'value' in o ? String((o as { value: unknown }).value) : String(o))).slice(0, 5)
    return `${name}:${opts.join('|')}${p.options.length > 5 ? '|…' : ''}`
  }
  return `${name}:${p.type}`
}

const jsxValue = (v: unknown): string | null => {
  if (typeof v === 'string') return v.length > 40 ? null : JSON.stringify(v)
  if (typeof v === 'number' || typeof v === 'boolean') return `{${String(v)}}`
  return null
}

/** Import + JSX de ejemplo. Muestra hasta 3 props con valor por defecto (preferentemente texto). */
export function usageSnippet(item: ManifestItem): string {
  const file = item.files[0]?.replace(/\.(tsx?|jsx?)$/, '') ?? item.name
  const name = item.exportName === 'default' ? item.name.replace(/(^|[-_])(\w)/g, (_m, _s, c: string) => c.toUpperCase()) : item.exportName
  const from = `"@/components/${item.library}/${item.name}/${file}"`
  const imp = item.exportName === 'default' ? `import ${name} from ${from}` : `import { ${name} } from ${from}`
  const defaults = item.defaultProps ?? {}
  const entries = Object.entries(item.props)
  const ranked = entries
    .filter(([k, p]) => p.type !== 'slot' && jsxValue(defaults[k] ?? p.default) != null)
    .sort(([, a], [, b]) => Number(b.type === 'text') - Number(a.type === 'text'))
    .slice(0, 3)
  const attrs = ranked.map(([k, p]) => `${k}=${jsxValue(defaults[k] ?? p.default)}`).join(' ')
  const slot = entries.find(([, p]) => p.type === 'slot')
  const open = `<${name}${attrs ? ' ' + attrs : ''}`
  const jsx = slot ? `${open}>…</${name}>` : `${open} />`
  return `${imp}\n${jsx}`
}

export function styling(item: ManifestItem): Styling {
  if (item.runtime === 'react-native') return 'react-native'
  if (item.runtime === 'html-css' || item.css) return 'css'
  return 'tailwind'
}

/** Calidad 0–100 a partir de señales objetivas del registry. */
export function qualityScore(item: ManifestItem, loc: number, licenseKind: LicenseKind): number {
  let q = 0
  if (item.status === 'ok') q += 40
  if (item.demo) q += 12
  if (Object.keys(item.props).length) q += 12
  if (item.description.trim()) q += 6
  q += licenseKind === 'permissive' ? 15 : licenseKind === 'attribution' ? 8 : 0
  const deps = item.dependencies.length + item.registryDependencies.length
  q += deps === 0 ? 10 : deps <= 2 ? 6 : deps <= 4 ? 2 : 0
  q += loc === 0 ? 0 : loc <= 250 ? 5 : loc <= 600 ? 3 : 0
  return Math.min(100, q)
}

/**
 * ¿El componente principal no recibe nada? (`export function X()`, `export const X = () =>`). Entonces su contenido
 * es fijo: las props del item.json no le llegan y hay que editar el archivo para cambiar textos o datos. Sin esto el
 * agente lo descubre abriendo el archivo (turnos y relectura). null si no se encuentra el export.
 */
export function takesNothing(src: string, exportName: string): boolean | null {
  const name = exportName.replace(/[$]/g, '\\$')
  const fn = exportName === 'default' ? /export\s+default\s+function\s*\w*\s*(?:<[^>]*>)?\s*\(([^)]*)\)/ : new RegExp(`export\\s+function\\s+${name}\\s*(?:<[^>]*>)?\\s*\\(([^)]*)\\)`)
  // `export const X: FC<XProps> = () => null`: las props las lee el padre (componentes de configuración), no es fijo
  const arrow = exportName === 'default' ? null : new RegExp(`export\\s+const\\s+${name}\\s*(:[^=]+)?=\\s*(?:React\\.memo\\()?\\s*(?:function\\s*\\w*)?\\s*\\(([^)]*)\\)`)
  const f = fn.exec(src)
  if (f) return f[1]!.trim() === ''
  const a = arrow?.exec(src)
  if (!a) return null
  if (a[1] && /<\s*\w/.test(a[1])) return null
  return a[2]!.trim() === ''
}

export function buildIndex(manifest: Manifest, readFile: (relPath: string) => string | null, now = new Date()): PuzelIndex {
  const libs = new Map(manifest.libraries.map((l) => [l.library, l]))
  const pieces: Piece[] = []
  for (let item of manifest.items) {
    if (item.status === 'broken') continue
    const lib = libs.get(item.library)
    const licenseKind: LicenseKind = lib?.licenseKind === 'restricted' ? 'restricted' : item.source.licenseKind
    let loc = 0
    let fixed = false
    for (const [k, f] of item.files.entries()) {
      const src = readFile(`${item.dir}/${f}`)
      if (src) loc += src.split('\n').length
      if (src && k === 0) fixed = takesNothing(src, item.exportName) === true
    }
    // contenido fijo: sus props no existen de verdad (no se ofrecen, ni suman calidad)
    if (fixed) item = { ...item, props: {}, defaultProps: undefined }
    const runtime: Runtime = item.runtime === 'react-native' ? 'react-native' : 'web'
    pieces.push({
      id: item.id,
      title: item.title,
      library: item.library,
      libraryTitle: lib?.title ?? item.library,
      description: item.description.trim(),
      categories: item.categories,
      tags: item.tags.filter((t) => t !== item.library),
      runtime,
      styling: styling(item),
      deps: [...new Set(item.dependencies.map(depName))].filter((d) => d !== 'react' && d !== 'react-dom').sort(),
      pieceDeps: item.registryDependencies,
      license: item.source.license,
      licenseKind,
      exportName: item.exportName,
      props: Object.entries(item.props).map(([k, p]) => propSummary(k, p)),
      usage: usageSnippet(item),
      loc,
      quality: qualityScore(item, loc, licenseKind),
      group: '',
      ...(fixed ? { fixed: true } : {}),
    })
  }
  const libTitles = new Map(manifest.libraries.map((l) => [l.library, l.title]))
  for (const p of pieces) p.group = groupKey(p, libTitles.get(p.library))
  return { version: 1, generatedAt: now.toISOString(), pieces, groups: buildGroups(pieces) }
}
