/**
 * `plan`: ve la app como un puzzle. Descompone el pedido (y/o lo que ya tiene el proyecto) en ranuras con el léxico,
 * busca 1 pieza + alternativas por ranura y las hace calzar entre sí: si una librería cubre varias ranuras con
 * calidad parecida, se prefiere (un «kit» coherente en estilo en vez de un collage).
 */
import { BLUEPRINTS, FIELD_WORDS, LOOSE_SLOTS, PROP_FIELDS, SLOT_PROP_FIELDS, fold, type Field, type Slot } from './lexicon'
import type { Finder, Hit } from './search'
import type { Fingerprint, Piece } from './types'

export interface PlannedSlot {
  slot: Slot
  blueprint: string | null
  pick: Hit | null
  alternatives: Hit[]
  /** campos que el pedido exige en esta ranura y cuáles recibe la pieza elegida (o la mejor que había) */
  fit?: SlotFit
  /** había piezas que calzaban, pero ya llenan otra ranura */
  taken?: boolean
}

export interface SlotFit {
  needed: Field[]
  covered: Field[]
  missing: Field[]
  /** ninguna pieza recibe al menos la mitad: mejor escribirla a mano que instalar una que no se usará */
  none?: boolean
}

export interface Plan {
  blueprints: string[]
  slots: PlannedSlot[]
  kit: { library: string; covers: number } | null
  /** ranuras que ya existen en el proyecto (por nombre de archivo) y se saltan */
  alreadyThere: string[]
}

/** Ranuras del pedido: planos completos detectados + piezas sueltas mencionadas, sin repetir. */
export function slotsFor(request: string): { slot: Slot; blueprint: string | null }[] {
  // palabras completas: «precios» no debe activar «ios»
  const text = ` ${fold(request).replace(/[^a-z0-9]+/g, ' ')} `
  const said = (t: string) => text.includes(` ${t.replace(/[^a-z0-9]+/g, ' ')} `)
  // «en la página de inicio», «al dashboard»: es el lugar donde va la pieza, no un pedido de la app entera
  const asPlace = (t: string) => / (en|a|al|del|de|desde|dentro de)( la| el| mi| tu)? $/.test(text.slice(0, text.indexOf(` ${t.replace(/[^a-z0-9]+/g, ' ')} `) + 1))
  const asked = (t: string) => said(t) && !asPlace(t)
  const out = new Map<string, { slot: Slot; blueprint: string | null }>()
  for (const b of BLUEPRINTS) if (b.triggers.some(asked)) for (const s of b.slots) if (!out.has(s.id)) out.set(s.id, { slot: s, blueprint: b.id })
  for (const l of LOOSE_SLOTS) if (l.triggers.some(said) && !out.has(l.slot.id)) out.set(l.slot.id, { slot: l.slot, blueprint: null })
  // el selector de fechas ya trae su calendario: no se pide otro aparte
  if (out.has('datepicker')) out.delete('calendar')
  return [...out.values()]
}

/**
 * ¿La app pide varias páginas? Rutas escritas («/articulo/:slug»), «páginas», «rutas», «router», o pedidos que juntan
 * varias pantallas completas (landing + login + panel). Así la base trae React Router y el agente no gasta un turno
 * en instalarlo.
 */
export function wantsRouter(request: string, blueprints: string[] = []): boolean {
  const t = ` ${fold(request)} `
  if (/(^|\s)\/[a-z:][\w:-]*/.test(t)) return true
  if (/\b(paginas|rutas?|router|multipagina|varias pantallas|routes?|pages)\b/.test(t)) return true
  return blueprints.length >= 2
}

/** Campos que el pedido nombra y que esta ranura puede recibir. Vacío = el pedido no exige nada en particular. */
export function neededFields(request: string, slot: Slot): Field[] {
  if (!slot.fields?.length) return []
  const text = ` ${fold(request).replace(/[^a-z0-9]+/g, ' ')} `
  // la palabra que nombra la ranura no es un campo exigido: «precios» pide la sección, no un campo «precio» aparte
  const own = ` ${fold(`${slot.label} ${slot.query}`).replace(/[^a-z0-9]+/g, ' ')} `
  const named = slot.fields.filter((f) => FIELD_WORDS[f].some((w) => text.includes(` ${w} `) && !own.includes(` ${w} `)))
  if (!named.length) return []
  const implied: Field[] = []
  if (slot.fields.includes('title')) implied.push('title')
  if (slot.id === 'article') implied.push('body')
  return [...new Set([...implied, ...named])]
}

/**
 * Campos que la pieza recibe por props (`title:text`, `coverImage:text`, `children:slot`) o dentro de una lista
 * (`blogPosts:list(title|image|date)`: cada elemento trae esos campos). Con `slot`, los nombres se leen como en esa
 * ranura (en testimonios `text` es la cita).
 */
export function pieceFields(piece: Pick<Piece, 'props'>, slot?: string): Set<Field> {
  const out = new Set<Field>()
  const aliases = (slot && SLOT_PROP_FIELDS[slot]) || {}
  const read = (name: string) => {
    for (const [f, re] of Object.entries(PROP_FIELDS) as [Field, RegExp][]) if (re.test(name)) out.add(f)
    for (const [f, re] of Object.entries(aliases) as [Field, RegExp][]) if (re.test(name)) out.add(f)
  }
  for (const p of piece.props) {
    const [name = '', type = ''] = p.split(/:(.*)/s)
    const list = /^list\((.*)\)$/.exec(type)
    if (list) for (const k of list[1]!.split('|')) read(k)
    else read(name)
  }
  return out
}

export function fitOf(piece: Pick<Piece, 'props'>, needed: Field[], slot?: string): SlotFit {
  const has = pieceFields(piece, slot)
  const covered = needed.filter((f) => has.has(f))
  return { needed, covered, missing: needed.filter((f) => !has.has(f)) }
}

/** Mínimo para que una pieza «calce»: recibe al menos la mitad de los campos que pide el texto. */
export const FIT_MIN = 0.5
const FIT_WEIGHT = 30
const ratio = (f: SlotFit) => (f.needed.length ? f.covered.length / f.needed.length : 1)

const QUALITY_SLACK = 12
const SCORE_SLACK = 14

export function plan(request: string, finder: Finder, project: Fingerprint | null): Plan {
  const wanted = slotsFor(request)
  const existing = new Set((project?.components ?? []).map((c) => fold(c).replace(/[^a-z]/g, '')))
  const alreadyThere: string[] = []
  // web o móvil: una pieza de React Native no sirve en una app web (ni al revés); se decide por el proyecto o el pedido
  const runtime = project?.runtime ?? (wanted.some((w) => w.blueprint === 'mobile') ? 'react-native' : 'web')
  const rows: { slot: Slot; blueprint: string | null; hits: Hit[]; needed: Field[]; fit?: SlotFit }[] = []
  for (const w of wanted) {
    if (existing.has(w.slot.id.replace(/[^a-z]/g, ''))) {
      alreadyThere.push(w.slot.id)
      continue
    }
    const needed = neededFields(request, w.slot)
    // con campos exigidos se miran más candidatos: la que los recibe puede no estar entre las 8 primeras por nombre
    const limit = needed.length ? 16 : 8
    let hits = finder.find(w.slot.query, { categories: w.slot.categories, project, limit })
    if (!hits.length) hits = finder.find(w.slot.query, { project, limit })
    const sameRuntime = hits.filter((h) => h.piece.runtime === runtime)
    if (sameRuntime.length) hits = sameRuntime
    let fit: SlotFit | undefined
    if (needed.length && hits.length) {
      const scored = hits.map((h) => ({ h, f: fitOf(h.piece, needed, w.slot.id) }))
      const best = scored.reduce((a, b) => (ratio(b.f) > ratio(a.f) ? b : a))
      const ok = scored.filter((x) => ratio(x.f) >= FIT_MIN).sort((a, b) => b.h.score + ratio(b.f) * FIT_WEIGHT - (a.h.score + ratio(a.f) * FIT_WEIGHT))
      fit = ok.length ? undefined : { ...best.f, none: true }
      hits = ok.map((x) => x.h).slice(0, 8)
    } else hits = hits.slice(0, 8)
    rows.push({ ...w, hits, needed, fit })
  }

  // kit: librería presente entre las 4 mejores de más ranuras
  const votes = new Map<string, number>()
  for (const r of rows) for (const lib of new Set(r.hits.slice(0, 4).map((h) => h.piece.library))) votes.set(lib, (votes.get(lib) ?? 0) + 1)
  const [kitLib, covers] = [...votes.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0]
  const kit = kitLib && covers >= 2 ? { library: kitLib, covers } : null

  // una pieza llena una sola ranura: repetida (p. ej. la misma tarjeta como «lista» y como «artículo») no sirve
  const used = new Set<string>()
  const slots = rows.map((r): PlannedSlot => {
    const free = r.hits.filter((h) => !used.has(h.piece.id))
    let pick = free[0] ?? null
    if (pick && kit && pick.piece.library !== kit.library) {
      const alt = free.find((h) => h.piece.library === kit.library && h.piece.quality >= pick!.piece.quality - QUALITY_SLACK && h.score >= pick!.score - SCORE_SLACK)
      if (alt) pick = alt
    }
    // contenido propio: si la elegida trae el contenido escrito adentro, mejor una que lo reciba (si la hay)
    if (pick?.piece.fixed && r.slot.content) pick = free.find((h) => !h.piece.fixed) ?? pick
    if (pick) used.add(pick.piece.id)
    const fit = r.fit ?? (pick && r.needed.length ? fitOf(pick.piece, r.needed, r.slot.id) : undefined)
    return { slot: r.slot, blueprint: r.blueprint, pick, alternatives: r.hits.filter((h) => h !== pick).slice(0, 2), ...(fit ? { fit } : {}), ...(!pick && r.hits.length ? { taken: true } : {}) }
  })
  return { blueprints: [...new Set(wanted.map((w) => w.blueprint).filter((b): b is string => !!b))], slots, kit, alreadyThere }
}
