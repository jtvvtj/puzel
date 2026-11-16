/**
 * Acceso al registry desde el Studio y el runtime de preview.
 * - manifest: metadatos de todos los componentes (generado por packages/registry/scripts/build-manifest.ts)
 * - loadComponent / loadDemo: import dinámico (code-splitting: cada componente es su propio chunk)
 * - loadSource: código fuente crudo (pestaña Código + exportador)
 */
import type { ComponentType } from 'react'
import type { Manifest, ManifestEntry, PropField } from '@tgh/registry/schema'
import manifestJson from '@tgh/registry/manifest.json'

export const manifest = manifestJson as unknown as Manifest
export const items: ManifestEntry[] = manifest.items.filter((i) => i.status !== 'broken')
export const itemsById = new Map(manifest.items.map((i) => [i.id, i]))
export const librariesById = new Map(manifest.libraries.map((l) => [l.library, l]))

type Loader = () => Promise<Record<string, unknown>>
const modules = import.meta.glob<Record<string, unknown>>('../../../../packages/registry/items/*/*/*.{tsx,jsx,ts}')
const rawSources = import.meta.glob<string>('../../../../packages/registry/items/*/*/*.{tsx,jsx,ts,css,json}', {
  query: '?raw',
  import: 'default',
})

const PREFIX = '../../../../packages/registry/'
const keyFor = (item: ManifestEntry, file: string) => `${PREFIX}${item.dir}/${file}`

export async function loadModule(item: ManifestEntry, file: string) {
  const loader = modules[keyFor(item, file)] as Loader | undefined
  if (!loader) throw new Error(`No se encontró el módulo ${item.dir}/${file}`)
  return loader()
}

export async function loadComponent(item: ManifestEntry): Promise<ComponentType<Record<string, unknown>>> {
  const mod = await loadModule(item, item.files[0]!)
  const C = (item.exportName === 'default' ? mod.default : mod[item.exportName]) ?? mod.default
  if (!C) throw new Error(`${item.id}: el export "${item.exportName}" no existe en ${item.files[0]}`)
  return C as ComponentType<Record<string, unknown>>
}

export async function loadDemo(item: ManifestEntry): Promise<ComponentType | null> {
  if (!item.demo) return null
  const mod = await loadModule(item, item.demo)
  const C = mod.default ?? Object.values(mod).find((v) => typeof v === 'function')
  return (C as ComponentType) ?? null
}

export async function loadSource(item: ManifestEntry, file: string): Promise<string> {
  const loader = rawSources[keyFor(item, file)]
  if (!loader) throw new Error(`Sin fuente para ${item.dir}/${file}`)
  return loader()
}

/** Valores iniciales de props: defaults de cada campo + defaultProps del item. */
export function initialProps(item: ManifestEntry): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, f] of Object.entries(item.props) as [string, PropField][]) {
    if ('default' in f && f.default !== undefined) out[k] = f.default
  }
  return { ...out, ...item.defaultProps }
}

export const CATEGORY_LABELS: Record<string, string> = {
  button: 'Botones', card: 'Cards', 'text-animation': 'Texto animado', background: 'Backgrounds', effect: 'Efectos',
  loader: 'Loaders', input: 'Inputs', form: 'Formularios', toggle: 'Toggles', navigation: 'Navegación', hero: 'Heros',
  feature: 'Features', pricing: 'Pricing', testimonial: 'Testimonios', footer: 'Footers', cta: 'CTA', faq: 'FAQ',
  dialog: 'Diálogos', menu: 'Menús', tabs: 'Tabs', table: 'Tablas', chart: 'Gráficos', dashboard: 'Dashboards',
  auth: 'Auth', layout: 'Layout', list: 'Listas', media: 'Media', carousel: 'Carruseles', badge: 'Badges',
  avatar: 'Avatares', feedback: 'Feedback', cursor: 'Cursores', scroll: 'Scroll', '3d': '3D', icon: 'Íconos',
  'mobile-screen': 'Pantallas móviles', misc: 'Otros',
}

/**
 * Sanea props que llegan por URL o postMessage: solo keys declaradas en item.props/defaultProps,
 * solo valores primitivos (string/number/boolean), sin handlers ni URLs javascript:.
 */
const URL_PROP = /(href|src|url|link|image|img|poster|action|avatar|logo|background)$/i
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto', 'tel'])
const DANGEROUS_SCHEMES = new Set(['javascript', 'vbscript', 'data', 'file', 'blob'])

export function sanitizeProps(item: ManifestEntry, raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const allowed = new Set([...Object.keys(item.props), ...Object.keys(item.defaultProps)])
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.has(k) || /^on[A-Z]/.test(k) || k === 'dangerouslySetInnerHTML' || k === 'ref' || k === 'key') continue
    if (typeof v === 'string') {
      // se quitan caracteres de control/espacios antes de mirar el esquema (evita "java\tscript:")
      const compact = v.replace(/[\u0000-\u0020\u007f-\u009f]/g, '')
      const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase()
      if (URL_PROP.test(k)) {
        // props tipo URL: allowlist de esquemas (rutas relativas sin esquema permitidas)
        if (scheme && !SAFE_SCHEMES.has(scheme)) continue
      } else if (scheme && DANGEROUS_SCHEMES.has(scheme)) continue
      out[k] = v
    } else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v
    else if (v === null || v === undefined) out[k] = undefined
  }
  return out
}
