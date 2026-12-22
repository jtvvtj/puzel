/**
 * Índice liviano del registry (dist/manifest-index.json): lo que necesitan la grilla del libro,
 * la búsqueda, ⌘K y las colecciones. El detalle completo de cada item (props, archivos, preview…)
 * se carga por librería con `getItem` (registry-detail.ts); el canvas usa registry-full.ts.
 */
import type { ManifestIndex, ManifestIndexEntry } from '@puzel/registry/schema'
import indexJson from '@puzel/registry/manifest-index.json'

export const index = indexJson as unknown as ManifestIndex
/** Items visibles (status ≠ broken). */
export const items: ManifestIndexEntry[] = index.items.filter((i) => i.status !== 'broken' && !i.remote)
export const indexById = new Map(index.items.map((i) => [i.id, i]))
export const librariesById = new Map(index.libraries.map((l) => [l.library, l]))

export { CATEGORY_LABELS } from './category-labels'
