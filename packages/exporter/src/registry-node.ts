/** Reglas compartidas (canvas + exportador) para nodos que vienen del registry. */
import type { ManifestEntry } from './types'

/** Prop interna que elige si un nodo se renderiza como componente (props editables) o como su demo. */
export const VIEW_PROP = '_tghView'
/** Props que Puck inyecta y que nunca deben llegar al componente ni al código exportado. */
export const INTERNAL_PROPS = new Set(['id', 'puck', 'editMode', VIEW_PROP])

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
