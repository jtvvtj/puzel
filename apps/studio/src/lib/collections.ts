/**
 * Favoritos y colecciones del libro (IndexedDB vía Dexie).
 *
 * - Un único store de Zustand se suscribe UNA vez a `liveQuery` y reparte el estado a toda la app
 *   (1500 tarjetas no abren 1500 suscripciones). Los cambios desde otra pestaña también llegan.
 * - Si IndexedDB no está disponible (modo privado estricto, sandbox) el libro sigue funcionando:
 *   las mutaciones fallan en silencio y la UI queda vacía.
 */
import Dexie, { liveQuery, type Table } from 'dexie'
import { create } from 'zustand'
import { locale } from '@/lib/idioma'
import { t } from '@/lib/idioma'

export type Favorite = { id: string; addedAt: number }
export type ItemCollection = {
  id: string
  name: string
  description?: string
  /** ids de componentes "<library>/<name>", en el orden en que se agregaron */
  itemIds: string[]
  createdAt: number
  updatedAt: number
}

class LibraryDb extends Dexie {
  favorites!: Table<Favorite, string>
  collections!: Table<ItemCollection, string>
  constructor() {
    // nombre de antes de llamarse Puzel: cambiarlo dejaría sin datos a quien ya los tiene guardados
    super('tgh-book')
    this.version(1).stores({ favorites: 'id, addedAt', collections: 'id, name, updatedAt' })
  }
}

let db: LibraryDb | null = null
function getDb(): LibraryDb | null {
  if (db) return db
  try {
    if (typeof indexedDB === 'undefined') return null
    db = new LibraryDb()
    return db
  } catch {
    return null
  }
}

type LibraryState = {
  ready: boolean
  available: boolean
  favorites: Set<string>
  /** orden de favoritos (más reciente primero) */
  favoriteOrder: string[]
  collections: ItemCollection[]
}

export const useLibrary = create<LibraryState>(() => ({
  ready: false,
  available: true,
  favorites: new Set(),
  favoriteOrder: [],
  collections: [],
}))

let started = false
/** Arranca las suscripciones (idempotente). Se llama desde los hooks. */
export function startLibrary() {
  if (started) return
  started = true
  const d = getDb()
  if (!d) {
    useLibrary.setState({ ready: true, available: false })
    return
  }
  liveQuery(() => d.favorites.orderBy('addedAt').reverse().toArray()).subscribe({
    next: (rows) => useLibrary.setState({ favorites: new Set(rows.map((r) => r.id)), favoriteOrder: rows.map((r) => r.id), ready: true }),
    error: () => useLibrary.setState({ ready: true, available: false }),
  })
  liveQuery(() => d.collections.orderBy('updatedAt').reverse().toArray()).subscribe({
    next: (rows) => useLibrary.setState({ collections: rows, ready: true }),
    error: () => useLibrary.setState({ ready: true, available: false }),
  })
}

export function useFavorites() {
  startLibrary()
  return useLibrary((s) => s.favorites)
}
export function useIsFavorite(id: string) {
  startLibrary()
  return useLibrary((s) => s.favorites.has(id))
}
export function useCollections() {
  startLibrary()
  return useLibrary((s) => s.collections)
}
export function useCollection(id: string | null | undefined) {
  startLibrary()
  return useLibrary((s) => (id ? s.collections.find((c) => c.id === id) : undefined))
}

// ---------------------------------------------------------------- mutaciones

const safe = async <T>(fn: (d: LibraryDb) => Promise<T>): Promise<T | undefined> => {
  const d = getDb()
  if (!d) return undefined
  try {
    return await fn(d)
  } catch (e) {
    console.warn('[colecciones]', e)
    return undefined
  }
}

export async function toggleFavorite(id: string): Promise<boolean> {
  const r = await safe(async (d) => {
    const exists = await d.favorites.get(id)
    if (exists) {
      await d.favorites.delete(id)
      return false
    }
    await d.favorites.put({ id, addedAt: Date.now() })
    return true
  })
  return r ?? false
}

export async function clearFavorites() {
  await safe((d) => d.favorites.clear())
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)

export async function createCollection(name: string, itemIds: string[] = []): Promise<string | undefined> {
  const now = Date.now()
  const col: ItemCollection = { id: newId(), name: name.trim() || t('pantalla-barrido.coleccion.sin_nombre'), itemIds: [...new Set(itemIds)], createdAt: now, updatedAt: now }
  return safe(async (d) => {
    await d.collections.put(col)
    return col.id
  })
}

export async function updateCollection(id: string, patch: Partial<Pick<ItemCollection, 'name' | 'description' | 'itemIds'>>) {
  await safe((d) => d.collections.update(id, { ...patch, updatedAt: Date.now() }))
}

export async function deleteCollection(id: string) {
  await safe((d) => d.collections.delete(id))
}

/** Agrega o quita un componente de una colección. Devuelve true si quedó dentro. */
export async function toggleInCollection(colId: string, itemId: string): Promise<boolean> {
  const r = await safe(async (d) =>
    d.transaction('rw', d.collections, async () => {
      const c = await d.collections.get(colId)
      if (!c) return false
      const has = c.itemIds.includes(itemId)
      const itemIds = has ? c.itemIds.filter((x) => x !== itemId) : [...c.itemIds, itemId]
      await d.collections.update(colId, { itemIds, updatedAt: Date.now() })
      return !has
    }),
  )
  return r ?? false
}

export async function removeFromCollection(colId: string, itemId: string) {
  await safe(async (d) => {
    const c = await d.collections.get(colId)
    if (c) await d.collections.update(colId, { itemIds: c.itemIds.filter((x) => x !== itemId), updatedAt: Date.now() })
  })
}

// ---------------------------------------------------------------- exportación

export type ExportFormat = 'json' | 'markdown' | 'ids'

type ExportItem = { id: string; title: string; library: string; license: string; url: string }

/** Serializa una lista de componentes (colección o favoritos). */
export function serializeList(name: string, list: ExportItem[], format: ExportFormat): string {
  if (format === 'ids') return list.map((i) => i.id).join('\n')
  if (format === 'json')
    return JSON.stringify({ name, exportedAt: new Date().toISOString(), count: list.length, items: list }, null, 2)
  const lines = [`# ${name}`, '', `${list.length} componentes · exportado ${new Date().toLocaleDateString(locale())}`, '']
  for (const i of list) lines.push(`- **${i.title}** (\`${i.id}\`) — ${i.library}, ${i.license} · ${i.url}`)
  return lines.join('\n') + '\n'
}

export function downloadText(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'coleccion'

/** Valor del parámetro `add` de /canvas: ids separados por coma. */
export const canvasAddParam = (ids: string[]) => ids.join(',')
