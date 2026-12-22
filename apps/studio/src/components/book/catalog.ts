/**
 * Utilidades del catálogo del libro: búsqueda (MiniSearch), etiquetas, thumbnails, orden,
 * relacionados y visitas recientes. Sin React: se puede usar desde cualquier parte.
 */
import MiniSearch, { type SearchResult } from 'minisearch'
import type { ManifestEntry as FullEntry, ManifestIndexEntry as ManifestEntry } from '@puzel/registry/schema'
import { categoryLabel, items as registryItems, librariesById } from '@/lib/registry-index'
import { nombres, useIdioma } from '@/lib/idioma'
import { normalize } from './text'
import SIN_FOTO from '@/lib/sin-foto.json'
import { collator, relevanceCompare } from './order'

// ---------------------------------------------------------------- items

/**
 * Items visibles en el libro (status ≠ broken).
 * En desarrollo, `localStorage.setItem('puzel-stress', '300')` multiplica la lista para probar
 * la virtualización con miles de tarjetas.
 */
export const bookItems: ManifestEntry[] = (() => {
  if (!import.meta.env.DEV) return registryItems
  let n = 0
  try {
    n = Number(localStorage.getItem('puzel-stress') ?? 0)
  } catch {}
  if (!n || n < 2) return registryItems
  const out: ManifestEntry[] = []
  for (let k = 0; k < n; k++)
    for (const i of registryItems) out.push(k === 0 ? i : { ...i, id: `${i.id}#${k}`, title: `${i.title} ${k}` })
  return out
})()

export const libTitle = (lib: string) => librariesById.get(lib)?.title ?? lib
export const catLabel = (c: string) => categoryLabel(c, useIdioma.getState().idioma)

/** id real del registry (quita el sufijo del modo stress) */
export const realId = (id: string) => id.split('#')[0]!

// ---------------------------------------------------------------- thumbnails

const BASE = import.meta.env.BASE_URL
/** Thumbnail estático (WebP) generado por el smoke test. En oscuro intenta primero `<name>-dark.webp`. */
export const thumbUrl = (item: Pick<ManifestEntry, 'library' | 'name'>, variant: 'light' | 'dark' = 'light') =>
  `${BASE}thumbs/${item.library}/${item.name}${variant === 'dark' ? '-dark' : ''}.webp`

/** Recuerda qué thumbnails no existen para no volver a pedirlos (evita parpadeos al virtualizar). */
/** Piezas base que solas no muestran nada (lista que deja scripts/smoke.ts). */
export const sinFoto = new Set(SIN_FOTO)
export const missingThumbs = new Set<string>(SIN_FOTO.map((i) => `${BASE}thumbs/${i}.webp`))

// ---------------------------------------------------------------- búsqueda

export { normalize }

let index: MiniSearch<ManifestEntry> | null = null
let indexIdioma = ''
/** Se arma de nuevo si cambia el idioma: las categorías se buscan por su nombre en español y en el idioma elegido. */
function getIndex() {
  const idioma = useIdioma.getState().idioma
  if (index && indexIdioma === idioma) return index
  indexIdioma = idioma
  index = new MiniSearch<ManifestEntry>({
    idField: 'id',
    fields: ['title', 'name', 'tags', 'categories', 'libraryTitle', 'description'],
    storeFields: ['id'],
    processTerm: (t) => normalize(t),
    extractField: (doc, f) => {
      if (f === 'libraryTitle') return `${doc.library} ${libTitle(doc.library)}`
      if (f === 'categories') return doc.categories.map((c) => `${c} ${categoryLabel(c, 'es')}${idioma === 'es' ? '' : ` ${categoryLabel(c, idioma)}`}`).join(' ')
      if (f === 'name') return doc.name.replace(/-/g, ' ')
      const v = (doc as unknown as Record<string, unknown>)[f]
      return Array.isArray(v) ? v.join(' ') : String(v ?? '')
    },
    searchOptions: {
      prefix: true,
      fuzzy: (term) => (term.length > 4 ? 0.2 : false),
      combineWith: 'AND',
      boost: { title: 4, name: 3, tags: 2, categories: 2, libraryTitle: 1.5, description: 1 },
    },
  })
  index.addAll(bookItems)
  return index
}

export type SearchHit = { score: number; terms: string[] }

/** Busca y devuelve id → score + términos que coincidieron (para resaltar). */
export function searchItems(q: string): Map<string, SearchHit> {
  const out = new Map<string, SearchHit>()
  const query = q.trim()
  if (!query) return out
  const idx = getIndex()
  let res: SearchResult[] = idx.search(query)
  // si AND no encuentra nada, relajar a OR para no dejar al usuario con una pantalla vacía
  if (!res.length) res = idx.search(query, { combineWith: 'OR' })
  for (const r of res) out.set(r.id as string, { score: r.score, terms: r.terms })
  return out
}

/** Sugerencias de autocompletado (para el estado vacío). */
export function suggest(q: string, n = 5): string[] {
  if (!q.trim()) return []
  return getIndex()
    .autoSuggest(q, { fuzzy: 0.3, prefix: true, combineWith: 'OR' })
    .slice(0, n)
    .map((s) => s.suggestion)
}

/** Términos de la búsqueda + términos que coincidieron, normalizados, para resaltar texto. */
export function highlightTerms(q: string, hit?: SearchHit): string[] {
  const base = normalize(q)
    .split(/[\s,.;:]+/)
    .filter((t) => t.length > 1)
  return [...new Set([...(hit?.terms ?? []), ...base])].sort((a, b) => b.length - a.length)
}

// ---------------------------------------------------------------- orden

export type SortKey = 'relevance' | 'name' | 'library' | 'recent'
export const SORT_LABELS = nombres<SortKey>('pantalla-barrido.orden', ['relevance', 'name', 'library', 'recent'])

export function sortItems(list: ManifestEntry[], key: SortKey, hits?: Map<string, SearchHit>): ManifestEntry[] {
  const arr = [...list]
  switch (key) {
    case 'name':
      return arr.sort((a, b) => collator.compare(a.title, b.title))
    case 'library':
      return arr.sort((a, b) => collator.compare(libTitle(a.library), libTitle(b.library)) || collator.compare(a.title, b.title))
    case 'recent':
      return arr.sort((a, b) => (b.addedAt ?? '').localeCompare(a.addedAt ?? '') || collator.compare(a.title, b.title))
    default:
      if (hits?.size) return arr.sort((a, b) => (hits.get(b.id)?.score ?? 0) - (hits.get(a.id)?.score ?? 0))
      return arr.sort(relevanceCompare)
  }
}

/** Orden "del libro" (librería → título): base de anterior/siguiente en el detalle. */
export const bookOrder: ManifestEntry[] = sortItems(registryItems, 'library')
const bookOrderIndex = new Map(bookOrder.map((i, k) => [i.id, k]))

export function neighbors(id: string): { prev?: ManifestEntry; next?: ManifestEntry; index: number; total: number } {
  const k = bookOrderIndex.get(id)
  if (k == null) return { index: -1, total: bookOrder.length }
  return { prev: bookOrder[k - 1], next: bookOrder[k + 1], index: k, total: bookOrder.length }
}

/** Relacionados: comparten categoría; suman las etiquetas en común y bonifica la misma librería. */
export function relatedItems(item: ManifestEntry, n = 8): ManifestEntry[] {
  const tags = new Set(item.tags)
  const scored: [ManifestEntry, number][] = []
  for (const o of registryItems) {
    if (o.id === item.id) continue
    const cats = o.categories.filter((c) => item.categories.includes(c)).length
    if (!cats) continue
    const t = o.tags.filter((x) => tags.has(x)).length
    scored.push([o, cats * 3 + t + (o.library === item.library ? 1 : 0) + (o.status === 'ok' ? 0.5 : 0)])
  }
  return scored.sort((a, b) => b[1] - a[1] || collator.compare(a[0].title, b[0].title)).slice(0, n).map(([o]) => o)
}

// ---------------------------------------------------------------- preferencias locales

export function readPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v == null ? fallback : (JSON.parse(v) as T)
  } catch {
    return fallback
  }
}
export function writePref(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

const RECENT_KEY = 'puzel-recent'
export const getRecent = (): string[] => readPref<string[]>(RECENT_KEY, []).filter((id) => registryItems.some((i) => i.id === id))
export function pushRecent(id: string) {
  writePref(RECENT_KEY, [id, ...readPref<string[]>(RECENT_KEY, []).filter((x) => x !== id)].slice(0, 12))
}

// ---------------------------------------------------------------- instalación

export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun'
export const PMS: PackageManager[] = ['pnpm', 'npm', 'yarn', 'bun']

export function installCommand(pm: PackageManager, deps: string[]): string | null {
  if (!deps.length) return null
  const d = deps.join(' ')
  return pm === 'npm' ? `npm install ${d}` : pm === 'yarn' ? `yarn add ${d}` : pm === 'bun' ? `bun add ${d}` : `pnpm add ${d}`
}

/** `npx shadcn add <url>` cuando la fuente publica un registry-item JSON (formato shadcn). */
export function shadcnCommand(pm: PackageManager, item: Pick<FullEntry, 'library' | 'name' | 'source'>): string | null {
  const url = item.source.url
  const runner = pm === 'pnpm' ? 'pnpm dlx' : pm === 'yarn' ? 'yarn dlx' : pm === 'bun' ? 'bunx --bun' : 'npx'
  // componentes oficiales de shadcn/ui: se agregan por nombre
  if (item.library === 'shadcn' && /ui\.shadcn\.com/.test(url)) return `${runner} shadcn@latest add ${item.name}`
  const isRegistryJson = /\.json(\?.*)?$/.test(url) || /\/r\/[^/]+$/.test(url)
  if (!isRegistryJson) return null
  return `${runner} shadcn@latest add ${url}`
}
