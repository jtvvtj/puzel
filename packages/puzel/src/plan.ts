/**
 * `plan`: ve la app como un puzzle. Descompone el pedido (y/o lo que ya tiene el proyecto) en ranuras con el léxico,
 * busca 1 pieza + alternativas por ranura y las hace calzar entre sí: si una librería cubre varias ranuras con
 * calidad parecida, se prefiere (un «kit» coherente en estilo en vez de un collage).
 */
import { BLUEPRINTS, FIELD_WORDS, LOOSE_SLOTS, PROP_FIELDS, SLOT_PROP_FIELDS, fold, type Field, type Slot } from './lexicon'
import type { Finder, Hit } from './search'
import type { Fingerprint, Piece, Runtime } from './types'

export interface PlannedSlot {
  slot: Slot
  blueprint: string | null
  pick: Hit | null
  alternatives: Hit[]
  /** campos que el pedido exige en esta ranura y cuáles recibe la pieza elegida (o la mejor que había) */
  fit?: SlotFit
  /** había piezas que calzaban, pero ya llenan otra ranura */
  taken?: boolean
  /** por qué no se propone pieza aunque había candidatas (contenido fijo, no reciben datos, muy pesadas) */
  reason?: string
  /** cuántas candidatas calzaban enteras: con suficientes se eligió solo entre ellas, rotando por proyecto */
  full?: number
  /** líneas que se copian al encajar la elegida: las suyas más las de las piezas de las que depende */
  size?: number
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
  /** ranuras que los planos suelen llevar y el pedido no nombró: se mencionan, sin buscar piezas */
  optional: Slot[]
}

const norm = (s: string) => ` ${fold(s).replace(/[^a-z0-9]+/g, ' ').trim()} `
const ALL_SLOT_WORDS = BLUEPRINTS.flatMap((b) => b.slots.flatMap((s) => (s.words ?? []).map((w) => ({ id: s.id, w: norm(w) }))))

/**
 * Ranuras que el pedido nombra de verdad: la palabra aparece y no es un detalle de otra ranura («portada con llamado a
 * la acción» pide una portada que tenga botón, no una sección de llamado a la acción aparte). El detalle es lo que va
 * tras «con» en el mismo trozo (entre comas o «y») después de nombrar otra ranura.
 */
export function namedSlots(request: string): Set<string> {
  const out = new Set<string>()
  for (const part of fold(request).split(/[,.;:\n]| y | e /)) {
    const t = norm(part)
    for (const { id, w } of ALL_SLOT_WORDS) {
      const at = t.indexOf(w)
      if (at < 0) continue
      const before = t.slice(0, at + 1)
      const con = before.lastIndexOf(' con ')
      const detail = con >= 0 && ALL_SLOT_WORDS.some((o) => o.id !== id && before.slice(0, con + 1).includes(o.w))
      if (!detail) out.add(id)
    }
  }
  return out
}

/**
 * Ranuras del pedido. De cada plano detectado entran solo las que el pedido nombra más las imprescindibles (`core`):
 * proponer secciones que nadie pidió (logos, CTA, actividad…) hace instalar piezas que no se usan. Luego las piezas
 * sueltas mencionadas, sin repetir.
 */
export function slotsFor(request: string): { slot: Slot; blueprint: string | null }[] {
  return slotSplit(request).wanted
}

/** Las ranuras del pedido y, aparte, las que sus planos suelen llevar pero no se pidieron (solo para sugerirlas). */
export function slotSplit(request: string): { wanted: { slot: Slot; blueprint: string | null }[]; optional: Slot[] } {
  // palabras completas: «precios» no debe activar «ios»
  const text = ` ${fold(request).replace(/[^a-z0-9]+/g, ' ')} `
  const said = (t: string) => text.includes(` ${t.replace(/[^a-z0-9]+/g, ' ')} `)
  // «en la página de inicio», «al dashboard»: es el lugar donde va la pieza, no un pedido de la app entera
  const asPlace = (t: string) => / (en|a|al|del|de|desde|dentro de)( la| el| mi| tu)? $/.test(text.slice(0, text.indexOf(` ${t.replace(/[^a-z0-9]+/g, ' ')} `) + 1))
  const asked = (t: string) => said(t) && !asPlace(t)
  const named = namedSlots(request)
  const out = new Map<string, { slot: Slot; blueprint: string | null }>()
  const optional = new Map<string, Slot>()
  for (const b of BLUEPRINTS) {
    if (!b.triggers.some(asked) || (b.id === 'mobile' && esWeb(request))) continue
    for (const s of b.slots) {
      if (s.core || named.has(s.id)) {
        if (!out.has(s.id)) out.set(s.id, { slot: s, blueprint: b.id })
      } else optional.set(s.id, s)
    }
  }
  // «tabla comparativa» (de planes o funciones) es parte de la sección que compara, no una tabla de datos aparte
  const comparativa = / tabla(s)? (comparativa|de comparacion|comparando)/.test(text)
  for (const l of LOOSE_SLOTS) {
    if (!l.triggers.some(said) || out.has(l.slot.id)) continue
    if (l.slot.id === 'table' && comparativa && !/ tabla(s)? (de|con) (datos|pedidos|clientes|usuarios|productos|registros)/.test(text)) continue
    out.set(l.slot.id, { slot: l.slot, blueprint: null })
  }
  // el selector de fechas ya trae su calendario: no se pide otro aparte
  if (out.has('datepicker')) out.delete('calendar')
  for (const id of out.keys()) optional.delete(id)
  return { wanted: [...out.values()], optional: [...optional.values()] }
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
/** Con al menos tantas piezas que calzan enteras, se elige solo entre ellas (y se rota para que no salgan todas iguales). */
export const FULL_SUPPLY = 10

/** Hash estable (FNV-1a) del pedido + carpeta: el mismo proyecto recibe siempre la misma pieza, otro proyecto otra. */
export function seedOf(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0
  return h
}
/** Líneas propias + las de sus dependencias de piezas (transitivas, sin repetir). */
export function totalLoc(finder: Finder, id: string): number {
  const seen = new Set<string>()
  const go = (x: string): number => {
    if (seen.has(x)) return 0
    seen.add(x)
    const p = finder.byId.get(x)
    return p ? p.loc + p.pieceDeps.reduce((n, d) => n + go(d), 0) : 0
  }
  return go(id)
}

const ratio = (f: SlotFit) => (f.needed.length ? f.covered.length / f.needed.length : 1)

/**
 * Ranuras donde UNA pieza muestra todo el conjunto de datos (filas, series, columnas): tiene que recibirlos.
 * En listas y grillas de tarjetas no: una tarjeta que recibe título e imagen se repite por cada dato.
 */
const DATA_SLOTS = new Set(['table', 'chart', 'kanban', 'activity', 'timeline'])
/** Más que esto (con dependencias) el agente la descartaba por pesada. */
const MAX_LINES = 2500
export function receivesData(p: Pick<Piece, 'props'>): boolean {
  return p.props.some((s) => {
    const [name = '', type = ''] = s.split(/:(.*)/s)
    return /^list\(/.test(type) || /^(data|rows|items|columns|series|values|posts|products|tasks|cards|events|stats|metrics|entries|records)$/i.test(name)
  })
}

/**
 * «teléfono» o «celular» en el pedido de una página web es un dato de contacto o un tamaño de pantalla, no una app nativa.
 * Con eso solo, `plan --add` no creaba el proyecto y el agente se quedaba sin nada.
 */
export function esWeb(request: string): boolean {
  const t = fold(request)
  return /\b(pagina|paginas|sitio|web|landing|portafolio|blog|navegador)\b/.test(t) && !/\b(app movil|aplicacion movil|app nativa|mobile app|expo|react native|ios|iphone|android|app (para|de|en) (el |tu )?(celular|telefono))\b/.test(t)
}

const QUALITY_SLACK = 12
const SCORE_SLACK = 14

export function plan(request: string, finder: Finder, project: Fingerprint | null, o: { runtime?: Runtime } = {}): Plan {
  const { wanted, optional } = slotSplit(request)
  const existing = new Set((project?.components ?? []).map((c) => fold(c).replace(/[^a-z]/g, '')))
  const alreadyThere: string[] = []
  // web o móvil: una pieza de React Native no sirve en una app web (ni al revés); se decide por el proyecto o el pedido
  const runtime = project?.runtime ?? o.runtime ?? (wanted.some((w) => w.blueprint === 'mobile') ? 'react-native' : 'web')
  const rows: { slot: Slot; blueprint: string | null; hits: Hit[]; needed: Field[]; fit?: SlotFit; full?: number }[] = []
  for (const w of wanted) {
    if (existing.has(w.slot.id.replace(/[^a-z]/g, ''))) {
      alreadyThere.push(w.slot.id)
      continue
    }
    const needed = neededFields(request, w.slot)
    // con campos exigidos, o en ranuras donde la pieza tiene que recibir los datos, se miran más candidatos: la que
    // sirve puede no estar entre las 8 primeras por nombre (había 18 tablas que reciben filas y el plan decía «sin pieza»)
    // solo con categoría (tabla, gráfico): sin ella, ampliar traía cualquier cosa que recibiera una lista (un «text
    // flipping board» como kanban)
    const data = DATA_SLOTS.has(w.slot.id) && !!w.slot.categories?.length
    const limit = needed.length || data ? 60 : 8
    const ungrouped = needed.length > 0 || data
    const search = (n: number) => {
      const h = finder.find(w.slot.query, { categories: w.slot.categories, project, limit: n, ungrouped })
      return h.length ? h : finder.find(w.slot.query, { project, limit: n, ungrouped })
    }
    // web o nativa, nunca mezcladas: si entre las primeras no hay de este runtime, se busca más hondo; sin ninguna,
    // la ranura queda sin pieza (antes una app Expo recibía piezas web)
    let hits = search(limit).filter((h) => h.piece.runtime === runtime)
    if (!hits.length && limit < 60) hits = search(60).filter((h) => h.piece.runtime === runtime)
    if (data) {
      const withData = hits.filter((h) => receivesData(h.piece))
      if (withData.length) hits = withData
    }
    let fit: SlotFit | undefined
    let full: number | undefined
    if (needed.length && hits.length) {
      const scored = hits.map((h) => ({ h, f: fitOf(h.piece, needed, w.slot.id) }))
      const best = scored.reduce((a, b) => (ratio(b.f) > ratio(a.f) ? b : a))
      const whole = scored.filter((x) => ratio(x.f) === 1).sort((a, b) => b.h.score - a.h.score)
      if (whole.length >= FULL_SUPPLY) {
        // suficientes enteras: solo esas; entre las de puntaje parecido, una según el proyecto (variedad reproducible)
        full = whole.length
        const top = whole[0]!.h.score
        const band = whole.filter((x) => x.h.score >= top - SCORE_SLACK)
        const chosen = band[seedOf(`${request}|${project?.dir ?? ''}|${w.slot.id}`) % band.length]!
        hits = [chosen, ...whole.filter((x) => x !== chosen)].map((x) => x.h).slice(0, 8)
      } else {
        const ok = scored.filter((x) => ratio(x.f) >= FIT_MIN).sort((a, b) => b.h.score + ratio(b.f) * FIT_WEIGHT - (a.h.score + ratio(a.f) * FIT_WEIGHT))
        fit = ok.length ? undefined : { ...best.f, none: true }
        hits = ok.map((x) => x.h).slice(0, 8)
      }
    } else hits = hits.slice(0, 8)
    rows.push({ ...w, hits, needed, fit, full })
  }

  // kit: librería presente entre las 4 mejores de más ranuras
  const votes = new Map<string, number>()
  for (const r of rows) for (const lib of new Set(r.hits.slice(0, 4).map((h) => h.piece.library))) votes.set(lib, (votes.get(lib) ?? 0) + 1)
  const [kitLib, covers] = [...votes.entries()].sort((a, b) => b[1] - a[1])[0] ?? [null, 0]
  const kit = kitLib && covers >= 2 ? { library: kitLib, covers } : null

  // una pieza llena una sola ranura: repetida (p. ej. la misma tarjeta como «lista» y como «artículo») no sirve
  const used = new Set<string>()
  const slots = rows.map((r): PlannedSlot => {
    // solo piezas que el agente pueda usar por props: en el benchmark rechazaba las de contenido fijo, las que no
    // reciben los datos (una tabla cuyas props son solo título y periodo) y las muy pesadas, y gastaba turnos en
    // revisarlas. Sin ninguna usable, la ranura queda para escribirla, con el motivo.
    const reachable = r.hits.filter((h) => !used.has(h.piece.id))
    const why = (h: Hit) =>
      r.slot.content && h.piece.fixed
        ? 'traen el contenido fijo (no lo reciben por props)'
        : DATA_SLOTS.has(r.slot.id) && !receivesData(h.piece)
          ? 'no reciben los datos por props'
          : totalLoc(finder, h.piece.id) > MAX_LINES
            ? `pesan más de ${MAX_LINES} líneas con sus dependencias`
            : null
    const free = reachable.filter((h) => !why(h))
    const reason = !free.length && reachable.length ? `las de la biblioteca ${why(reachable[0]!)}` : undefined
    let pick = free[0] ?? null
    // código: si la primera falla reglas de calidad y hay otra de puntaje parecido que las cumple todas, va esa
    const fails = (h: Hit) => h.piece.rules?.length ?? 0
    if (pick && fails(pick)) {
      const clean = free.find((h) => !fails(h) && h.score >= pick!.score - SCORE_SLACK)
      if (clean) pick = clean
    }
    // con suficientes enteras manda la rotación (variedad entre proyectos); el kit solo ordena las demás ranuras, y
    // nunca a cambio de una pieza que falle más reglas
    if (pick && kit && !r.full && pick.piece.library !== kit.library) {
      const alt = free.find((h) => h.piece.library === kit.library && fails(h) <= fails(pick!) && h.piece.quality >= pick!.piece.quality - QUALITY_SLACK && h.score >= pick!.score - SCORE_SLACK)
      if (alt) pick = alt
    }
    // contenido propio: si la elegida trae el contenido escrito adentro, mejor una que lo reciba (si la hay)
    if (pick?.piece.fixed && r.slot.content) pick = free.find((h) => !h.piece.fixed) ?? pick
    if (pick) used.add(pick.piece.id)
    const size = pick ? totalLoc(finder, pick.piece.id) : undefined
    const fit = r.fit ?? (pick && r.needed.length ? fitOf(pick.piece, r.needed, r.slot.id) : undefined)
    return { slot: r.slot, blueprint: r.blueprint, pick, alternatives: r.hits.filter((h) => h !== pick).slice(0, 2), ...(fit ? { fit } : {}), ...(!pick && r.hits.length && !reason ? { taken: true } : {}), ...(reason ? { reason } : {}), ...(r.full ? { full: r.full } : {}), ...(size ? { size } : {}) }
  })
  return { blueprints: [...new Set(wanted.map((w) => w.blueprint).filter((b): b is string => !!b))], slots, kit, alreadyThere, optional }
}
