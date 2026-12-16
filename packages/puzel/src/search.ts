/**
 * `find`: búsqueda de piezas con encaje. BM25 (MiniSearch) sobre título, descripción, etiquetas y categorías, con
 * sinónimos es/en; luego filtros de encaje (runtime, licencia, estilos) y un puntaje que suma calidad y castiga
 * dependencias nuevas. Devuelve un resultado por grupo (representante + variantes) para no repetir casi-iguales.
 */
import MiniSearch from 'minisearch'
import type { Fingerprint, LicenseKind, Piece, PuzelIndex, Runtime } from './types'
import { expandQuery, fold } from './lexicon'

export interface FindOptions {
  runtime?: Runtime
  /** categorías del registry aceptadas (alguna) */
  categories?: string[]
  /** por defecto se excluyen las restringidas (no redistribuibles) */
  licenses?: LicenseKind[]
  /** proyecto destino: castiga dependencias que no tiene y descarta runtimes que no calzan */
  project?: Fingerprint | null
  /** preferir piezas de estas librerías (kits coherentes) */
  preferLibraries?: string[]
  limit?: number
  /** sin juntar variantes: cada pieza compite sola (el plan lo usa al exigir campos: dos «Testimonials» de librerías
   * distintas comparten grupo pero no reciben los mismos datos) */
  ungrouped?: boolean
}

export interface Hit {
  piece: Piece
  score: number
  /** dependencias npm que faltan en el proyecto */
  missingDeps: string[]
  variants: number
  alternatives: string[]
}

export class Finder {
  readonly byId: Map<string, Piece>
  private readonly groupSize: Map<string, number>
  private readonly groupMembers: Map<string, string[]>
  private readonly ms: MiniSearch<Piece>

  constructor(readonly index: PuzelIndex) {
    this.byId = new Map(index.pieces.map((p) => [p.id, p]))
    this.groupSize = new Map(index.groups.map((g) => [g.key, g.pieces.length]))
    this.groupMembers = new Map(index.groups.map((g) => [g.key, g.pieces]))
    this.ms = new MiniSearch<Piece>({
      idField: 'id',
      fields: ['title', 'name', 'categories', 'tags', 'description', 'libraryTitle', 'group'],
      storeFields: [],
      processTerm: (t) => fold(t),
      extractField: (doc, f) => {
        if (f === 'name') return doc.id.split('/')[1]!.replace(/-/g, ' ')
        if (f === 'group') return doc.group.split(':')[1] ?? ''
        const v = (doc as unknown as Record<string, unknown>)[f]
        return Array.isArray(v) ? v.join(' ') : String(v ?? '')
      },
      searchOptions: { prefix: true, fuzzy: (t) => (t.length > 5 ? 0.15 : false), boost: { title: 4, name: 3, group: 3, categories: 2.5, tags: 1.5, description: 1, libraryTitle: 1 } },
    })
    this.ms.addAll(index.pieces)
  }

  find(query: string, o: FindOptions = {}): Hit[] {
    const limit = o.limit ?? 8
    const licenses = o.licenses ?? ['permissive', 'attribution']
    const runtime = o.runtime ?? o.project?.runtime ?? undefined
    const projectDeps = new Set(o.project?.deps ?? [])
    const prefer = new Set(o.preferLibraries ?? [])
    const raw = this.ms.search(expandQuery(query), { combineWith: 'OR' })
    const max = raw[0]?.score ?? 1
    const best = new Map<string, Hit>()
    for (const r of raw.slice(0, 600)) {
      const p = this.byId.get(String(r.id))
      if (!p) continue
      if (!licenses.includes(p.licenseKind)) continue
      if (runtime && p.runtime !== runtime) continue
      if (o.categories?.length && !p.categories.some((c) => o.categories!.includes(c))) continue
      const missingDeps = o.project ? p.deps.filter((d) => !projectDeps.has(d)) : []
      const score = (r.score / max) * 60 + p.quality * 0.35 - missingDeps.length * 3 + (prefer.has(p.library) ? 8 : 0)
      const key = o.ungrouped ? p.id : p.group
      const prev = best.get(key)
      if (!prev || score > prev.score) best.set(key, { piece: p, score, missingDeps, variants: 0, alternatives: [] })
    }
    const hits = [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit)
    for (const h of hits) {
      const members = this.groupMembers.get(h.piece.group) ?? []
      h.variants = (this.groupSize.get(h.piece.group) ?? 1) - 1
      h.alternatives = members.filter((id) => id !== h.piece.id && licenses.includes(this.byId.get(id)!.licenseKind)).slice(0, 2)
    }
    return hits
  }
}
