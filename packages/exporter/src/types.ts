import type { LibraryInfo, ManifestEntry, PropField } from '@puzel/registry/schema'

export type { LibraryInfo, ManifestEntry, PropField }

/** Nodo del árbol de Puck (`data.content[i]` o elemento dentro de un slot). */
export interface PuckNode {
  type: string
  props: Record<string, unknown>
}

/** Subconjunto de `Data` de Puck que el exportador necesita (sin depender de Puck/React). */
export interface PuckData {
  root?: { props?: Record<string, unknown> } & Record<string, unknown>
  content: PuckNode[]
  /** API legacy de DropZone (`"<id>:<zona>"`). El canvas usa slots, pero se tolera. */
  zones?: Record<string, PuckNode[]>
}

export interface ManifestLike {
  items: ManifestEntry[]
  libraries: LibraryInfo[]
}

/** Archivos del proyecto exportado: ruta relativa → contenido de texto. */
export type FileMap = Record<string, string>
