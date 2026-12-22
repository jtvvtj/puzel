/**
 * Manifest completo (todas las librerías), para el canvas y los exportadores, que necesitan las
 * props de todos los items. Usa top-level await: solo lo importan módulos de rutas lazy, así el
 * libro no paga su costo.
 */
import type { Manifest, ManifestEntry } from '@puzel/registry/schema'
import { index, librariesById } from './registry-index'
import { libraryNames, loadLibrary } from './registry-detail'

const loaded = await Promise.all(libraryNames.map((l) => loadLibrary(l)))
const byId = new Map<string, ManifestEntry>()
for (const m of loaded) for (const [id, e] of m) byId.set(id, e)

/** Mismo orden que el índice. */
const all: ManifestEntry[] = index.items.map((i) => byId.get(i.id)).filter((e): e is ManifestEntry => !!e)

export const manifest: Manifest = { generatedAt: index.generatedAt, libraries: index.libraries, items: all }
export const items: ManifestEntry[] = all.filter((i) => i.status !== 'broken' && !i.remote)
export const itemsById = new Map(all.map((i) => [i.id, i]))
export { librariesById }
export { initialProps, loadComponent, loadDemo, loadSource } from './registry-detail'
