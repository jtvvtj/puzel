/** Reglas compartidas (canvas + exportador) para nodos que vienen del registry. */
import type { ManifestEntry, ManifestLike } from './types'

/** Prop interna que elige si un nodo se renderiza como componente (props editables) o como su demo. */
export const VIEW_PROP = '_tghView'
/** Prop interna: alto del contenedor de los items `preview.layout: "fill"` (backgrounds, heros, efectos). */
export const HEIGHT_PROP = '_tghHeight'
/** Props que Puck inyecta (o internas del canvas) y que nunca deben llegar al componente ni al código exportado. */
export const INTERNAL_PROPS = new Set(['id', 'puck', 'editMode', VIEW_PROP, HEIGHT_PROP])

/**
 * Alturas del contenedor para items "fill": sin un alto definido, un background absoluto mide 0 px.
 * Clases literales completas (las escanea Tailwind en el Studio y en el proyecto exportado).
 */
export const FILL_HEIGHTS = {
  auto: '',
  sm: 'h-80',
  md: 'h-[480px]',
  lg: 'h-[640px]',
  screen: 'h-screen',
} as const
export const FILL_HEIGHT_LABELS: Record<keyof typeof FILL_HEIGHTS, string> = {
  auto: 'Automático (sin contenedor)',
  sm: '320 px',
  md: '480 px',
  lg: '640 px',
  screen: 'Pantalla completa',
}
export type FillHeight = keyof typeof FILL_HEIGHTS

export const isFillItem = (item: ManifestEntry) => item.preview?.layout === 'fill'

/** Clases del contenedor de un item "fill", o null si no lleva contenedor. */
export function fillWrapperClass(item: ManifestEntry, props: Record<string, unknown>): string | null {
  if (!isFillItem(item)) return null
  const raw = props[HEIGHT_PROP]
  const h: FillHeight = typeof raw === 'string' && raw in FILL_HEIGHTS ? (raw as FillHeight) : 'md'
  if (h === 'auto') return null
  return `relative w-full overflow-hidden ${FILL_HEIGHTS[h]}`
}

export type NodeView = 'component' | 'demo'

export const hasEditableProps = (item: ManifestEntry) => Object.keys(item.props).length > 0

/**
 * Sin props editables, el componente "pelado" suele verse vacío (p. ej. un Card sin hijos),
 * así que por defecto se usa su demo si existe.
 */
export const defaultView = (item: ManifestEntry): NodeView => (item.demo && !hasEditableProps(item) ? 'demo' : 'component')

export function resolveView(item: ManifestEntry, props: Record<string, unknown>): NodeView {
  const v = props[VIEW_PROP]
  if (v === 'demo' && item.demo) return 'demo'
  if (v === 'component') return 'component'
  return defaultView(item)
}

export const slotKeys = (item: ManifestEntry) => Object.entries(item.props).filter(([, f]) => f.type === 'slot').map(([k]) => k)

/** Una licencia "restricted" (Commons Clause, no redistribuir…) en el item o su librería. */
export const isRestricted = (item: ManifestEntry, libKind?: string) => item.source.licenseKind === 'restricted' || libKind === 'restricted'

export type ExclusionInfo = { reason: 'restricted' | 'depends'; via?: string }

/**
 * Ids de items que hay que excluir cuando se pide "sin licencias restringidas": los restringidos
 * (por item o por librería) y los que dependen de ellos vía `registryDependencies` (transitivo),
 * porque sus imports quedarían rotos.
 */
export function restrictedClosure(manifest: ManifestLike): Map<string, ExclusionInfo> {
  const libKind = new Map(manifest.libraries.map((l) => [l.library, l.licenseKind]))
  const out = new Map<string, ExclusionInfo>()
  for (const it of manifest.items) if (isRestricted(it, libKind.get(it.library))) out.set(it.id, { reason: 'restricted' })
  let changed = true
  while (changed) {
    changed = false
    for (const it of manifest.items) {
      if (out.has(it.id)) continue
      const via = it.registryDependencies.find((d) => out.has(d))
      if (via) {
        out.set(it.id, { reason: 'depends', via })
        changed = true
      }
    }
  }
  return out
}

/** Texto del aviso cuando se excluye un item por licencia. */
export function exclusionMessage(id: string, info: ExclusionInfo): string {
  return info.reason === 'restricted'
    ? `${id} tiene licencia restringida: se excluyó del proyecto exportado.`
    : `${id} depende de ${info.via} (licencia restringida): se excluyó del proyecto exportado.`
}
