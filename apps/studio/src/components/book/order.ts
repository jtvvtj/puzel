/**
 * Orden del libro sin búsqueda («relevancia»). Sin dependencias del índice: lo usan la grilla y también el build,
 * que pinta las primeras tarjetas en el HTML estático (src/lib/book-head.ts). Si cambia aquí, cambian las dos.
 */
type Rankable = { title: string; status: string; hasDemo?: boolean; hasProps?: boolean }

export const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true })

/** Primero los verificados por el smoke test, con demo y con props editables. */
export const curated = (i: Rankable) => (i.status === 'ok' ? 4 : 0) + (i.hasDemo ? 2 : 0) + (i.hasProps ? 1 : 0)

export const relevanceCompare = (a: Rankable, b: Rankable) => curated(b) - curated(a) || collator.compare(a.title, b.title)
