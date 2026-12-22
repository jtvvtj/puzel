/**
 * Vista activa de la biblioteca personal en /book: todos, favoritos o una colección.
 * Vive fuera de la URL (las colecciones son locales a este navegador) y se recuerda por sesión.
 */
import { create } from 'zustand'

export type LibraryView = { kind: 'all' } | { kind: 'favorites' } | { kind: 'collection'; id: string }

const KEY = 'puzel-book-view'
const read = (): LibraryView => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as LibraryView | null
    if (v && (v.kind === 'all' || v.kind === 'favorites' || (v.kind === 'collection' && typeof v.id === 'string'))) return v
  } catch {}
  return { kind: 'all' }
}

export const useLibraryView = create<{ view: LibraryView }>(() => ({ view: read() }))
export function setLibraryView(view: LibraryView) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(view))
  } catch {}
  useLibraryView.setState({ view })
}
