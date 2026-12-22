/**
 * Detalle del registry bajo demanda: cada librería tiene su `dist/manifest/<library>.json` con las
 * entradas completas; se carga la primera vez que se pide un item de esa librería y queda en caché.
 * También los loaders de componentes, demos y fuentes.
 */
import { useEffect, useState, type ComponentType } from 'react'
import type { ManifestEntry, PropField } from '@puzel/registry/schema'

const libraryFiles = import.meta.glob<ManifestEntry[]>('../../../../packages/registry/dist/manifest/*.json', { import: 'default' })
const LIB_PREFIX = '../../../../packages/registry/dist/manifest/'

const libraries = new Map<string, Promise<Map<string, ManifestEntry>>>()
const resolved = new Map<string, ManifestEntry>()

/** Carga (una vez) todas las entradas completas de una librería. */
export function loadLibrary(library: string): Promise<Map<string, ManifestEntry>> {
  let p = libraries.get(library)
  if (!p) {
    const loader = libraryFiles[`${LIB_PREFIX}${library}.json`]
    p = loader
      ? loader().then((entries) => {
          const m = new Map(entries.map((e) => [e.id, e]))
          for (const e of entries) resolved.set(e.id, e)
          return m
        })
      : Promise.resolve(new Map<string, ManifestEntry>())
    // si falla la red, el próximo intento vuelve a pedirla
    p.catch(() => libraries.delete(library))
    libraries.set(library, p)
  }
  return p
}

/** Lista de librerías con detalle disponible (para cargar el manifest completo). */
export const libraryNames = Object.keys(libraryFiles).map((k) => k.slice(LIB_PREFIX.length, -'.json'.length))

/** Entrada completa de un item, o null si no existe. */
export async function getItem(id: string): Promise<ManifestEntry | null> {
  const hit = resolved.get(id)
  if (hit) return hit
  const library = id.split('/')[0]
  if (!library) return null
  return (await loadLibrary(library)).get(id) ?? null
}

/** Entrada ya cargada (sin esperar), si la hay. */
export const peekItem = (id: string): ManifestEntry | undefined => resolved.get(id)

export type ItemState = { status: 'loading' } | { status: 'ready'; item: ManifestEntry } | { status: 'missing' }

/** Hook: entrada completa de un item (carga su librería si hace falta). */
export function useItem(id: string): ItemState {
  const [state, setState] = useState<ItemState>(() => {
    const hit = resolved.get(id)
    return hit ? { status: 'ready', item: hit } : { status: 'loading' }
  })
  useEffect(() => {
    let alive = true
    const hit = resolved.get(id)
    if (hit) setState({ status: 'ready', item: hit })
    else {
      setState({ status: 'loading' })
      getItem(id).then(
        (item) => alive && setState(item ? { status: 'ready', item } : { status: 'missing' }),
        () => alive && setState({ status: 'missing' }),
      )
    }
    return () => {
      alive = false
    }
  }, [id])
  return state
}

// ---------------------------------------------------------------- loaders

type Loader = () => Promise<Record<string, unknown>>
type LibLoaders = { modules: Record<string, Loader>; sources: Record<string, () => Promise<string>> }
/** Un archivo por librería (generado por build-manifest.ts) con sus import.meta.glob de módulos y fuentes. */
const libLoaders = import.meta.glob<LibLoaders>('../../../../packages/registry/dist/loaders/*.ts')
const LOADERS_PREFIX = '../../../../packages/registry/dist/loaders/'

async function loadersFor(item: ManifestEntry): Promise<LibLoaders> {
  const get = libLoaders[`${LOADERS_PREFIX}${item.library}.ts`]
  if (!get) throw new Error(`Sin loaders para la librería ${item.library}`)
  return get()
}
// las claves de los glob de dist/loaders/<lib>.ts son relativas a ese archivo
const keyFor = (item: ManifestEntry, file: string) => `../../${item.dir}/${file}`

export async function loadModule(item: ManifestEntry, file: string) {
  const loader = (await loadersFor(item)).modules[keyFor(item, file)]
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
  const loader = (await loadersFor(item)).sources[keyFor(item, file)]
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
