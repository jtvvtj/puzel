/**
 * Índice liviano del registry (dist/manifest-index.json): lo que necesitan la grilla del libro,
 * la búsqueda, ⌘K y las colecciones. El detalle completo de cada item (props, archivos, preview…)
 * se carga por librería con `getItem` (registry-detail.ts); el canvas usa registry-full.ts.
 */
import type { ManifestIndex, ManifestIndexEntry } from '@tgh/registry/schema'
import indexJson from '@tgh/registry/manifest-index.json'

export const index = indexJson as unknown as ManifestIndex
/** Items visibles (status ≠ broken). */
export const items: ManifestIndexEntry[] = index.items.filter((i) => i.status !== 'broken')
export const indexById = new Map(index.items.map((i) => [i.id, i]))
export const librariesById = new Map(index.libraries.map((l) => [l.library, l]))

export const CATEGORY_LABELS: Record<string, string> = {
  button: 'Botones', card: 'Cards', 'text-animation': 'Texto animado', background: 'Backgrounds', effect: 'Efectos',
  loader: 'Loaders', input: 'Inputs', form: 'Formularios', toggle: 'Toggles', navigation: 'Navegación', hero: 'Heros',
  feature: 'Features', pricing: 'Pricing', testimonial: 'Testimonios', footer: 'Footers', cta: 'CTA', faq: 'FAQ',
  dialog: 'Diálogos', menu: 'Menús', tabs: 'Tabs', table: 'Tablas', chart: 'Gráficos', dashboard: 'Dashboards',
  auth: 'Auth', layout: 'Layout', list: 'Listas', media: 'Media', carousel: 'Carruseles', badge: 'Badges',
  avatar: 'Avatares', feedback: 'Feedback', cursor: 'Cursores', scroll: 'Scroll', '3d': '3D', icon: 'Íconos',
  'mobile-screen': 'Pantallas móviles', misc: 'Otros',
}
