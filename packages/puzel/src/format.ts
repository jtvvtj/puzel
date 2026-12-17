/**
 * Texto compacto de cada respuesta de Puzel. Lo lee un modelo: cada línea vale tokens, así que va lo justo para
 * decidir y nada de código de las piezas. Cada respuesta se corta a ~1,5 k tokens (≈6.000 caracteres).
 */
import type { AddResult } from './add'
import { cloneCommand, type BaseHit } from './base'
import type { Plan } from './plan'
import { RULE_LABEL, type RuleId } from './rules'
import { FIELD_LABEL, type Field } from './lexicon'
import type { Hit } from './search'
import type { Fingerprint, Piece } from './types'

export const MAX_CHARS = 6000

export function clip(text: string, max = MAX_CHARS): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return cut.slice(0, cut.lastIndexOf('\n')) + '\n… (recortado; pide menos resultados o una búsqueda más precisa)'
}

/** « · falla: tema, latencia» (reglas de calidad de código que no cumple). */
export const rulesNote = (p: Pick<Piece, 'rules'>) => (p.rules?.length ? ` · falla: ${p.rules.map((r) => RULE_LABEL[r as RuleId] ?? r).join(', ')}` : '')

const lic = (p: Piece) => (p.licenseKind === 'permissive' ? p.license : `${p.license} · ${p.licenseKind === 'attribution' ? 'requiere atribución' : 'restringida'}`)

export function pieceLine(h: Hit, k?: number): string {
  const p = h.piece
  const deps = p.deps.length ? ` · deps: ${p.deps.join(', ')}` : ''
  const miss = h.missingDeps.length ? ` (faltan: ${h.missingDeps.join(', ')})` : ''
  const vars = h.variants ? ` · +${h.variants} variantes${h.alternatives.length ? ` (${h.alternatives.join(', ')})` : ''}` : ''
  const fixed = p.fixed ? ' · contenido fijo (se edita en su archivo)' : ''
  return `${k != null ? `${k}. ` : ''}${p.id} — ${p.title} (${p.libraryTitle} · ${lic(p)}) · calidad ${p.quality} · ${p.loc} líneas${fixed}${rulesNote(p)}${deps}${miss}${vars}`
}

export function formatFind(query: string, hits: Hit[]): string {
  if (!hits.length) return `Sin piezas para «${query}». Prueba otras palabras (en inglés suele haber más) o escríbela tú.`
  return clip([`Piezas para «${query}» (una por grupo de casi-iguales; instala con puzel_add):`, ...hits.map((h, k) => pieceLine(h, k + 1))].join('\n'))
}

export function formatPiece(p: Piece): string {
  return clip(
    [
      `${p.id} — ${p.title} (${p.libraryTitle} · ${lic(p)})`,
      p.description && `Qué es: ${p.description}`,
      `Categorías: ${p.categories.join(', ')}${p.tags.length ? ` · etiquetas: ${p.tags.slice(0, 6).join(', ')}` : ''}`,
      `Runtime: ${p.runtime} · estilos: ${p.styling} · ${p.loc} líneas · calidad ${p.quality}`,
      p.deps.length ? `Dependencias npm: ${p.deps.join(', ')}` : 'Sin dependencias npm extra',
      p.pieceDeps.length && `Trae además: ${p.pieceDeps.join(', ')}`,
      p.props.length ? `Props: ${p.props.join(', ')}` : p.fixed ? 'Contenido fijo: no recibe props; sus textos y datos se editan en su archivo' : 'Sin props editables (se usa tal cual)',
      'Uso:',
      p.usage,
    ]
      .filter(Boolean)
      .join('\n'),
  )
}

export function formatScan(fp: Fingerprint): string {
  if (!fp.exists || fp.framework === 'none')
    return [`Proyecto: ${fp.dir} — nuevo (sin package.json).`, 'Sugerencia: puzel_base para partir de una plantilla, o crea un proyecto Vite + React + Tailwind v4 con alias @/.', ...fp.notes].join('\n')
  return clip(
    [
      `Proyecto: ${fp.dir}`,
      `Stack: ${fp.framework} · ${fp.runtime ?? 'sin React'} · ${fp.typescript ? 'TypeScript' : 'JavaScript'} · Tailwind ${fp.tailwind ?? 'no'} · shadcn ${fp.shadcn ? 'sí' : 'no'} · alias @/ ${fp.alias ? `→ ${fp.alias}` : 'no'}`,
      `Dependencias (${fp.deps.length}): ${fp.deps.slice(0, 40).join(', ')}${fp.deps.length > 40 ? ', …' : ''}`,
      fp.routes.length ? `Rutas/páginas: ${fp.routes.slice(0, 20).join(', ')}` : 'Rutas/páginas: ninguna detectada',
      fp.components.length ? `Componentes propios: ${fp.components.slice(0, 40).join(', ')}` : '',
      fp.installed.length ? `Piezas de tgh ya instaladas: ${fp.installed.join(', ')}` : '',
      ...fp.notes,
    ]
      .filter(Boolean)
      .join('\n'),
  )
}

const labels = (fs: Field[]) => fs.map((f) => FIELD_LABEL[f]).join(', ')

/**
 * `opts.base`: la base ya se creó y las piezas NO se encajaron; el agente elige cuáles encajar con puzel_add. Por eso
 * cada ranura trae su tamaño y su uso en una línea: decide sin abrir nada.
 */
export function formatPlan(request: string, pl: Plan, bases: BaseHit[], opts: { added?: boolean; base?: boolean } = {}): string {
  if (!pl.slots.length && !bases.length) return `No reconocí piezas en «${request}». Nombra las partes (p. ej. «landing con precios y FAQ», «dashboard con tabla y gráfico») o usa puzel_find.`
  const lines = [`Puzzle de «${request.length > 140 ? `${request.slice(0, 140)}…` : request}»${pl.blueprints.length ? ` (${pl.blueprints.join(' + ')})` : ''}:`]
  if (pl.kit) lines.push(`Kit coherente: ${pl.kit.library} cubre ${pl.kit.covers} ranuras (se prefirió cuando la calidad era parecida).`)
  for (const s of pl.slots) {
    if (!s.pick) {
      const why = s.fit?.none ? ` (ninguna pieza recibe ${labels(s.fit.missing)})` : s.reason ? ` (${s.reason})` : s.taken ? ' (la que calzaba ya llena otra ranura)' : ''
      lines.push(`- ${s.slot.label}: sin pieza → escríbela tú${why}`)
      continue
    }
    const p = s.pick.piece
    const alts = s.alternatives.map((a) => a.piece.id).join(', ')
    const fit = s.fit
      ? s.full && !s.fit.missing.length
        ? `\n    recibe todo lo pedido (${labels(s.fit.covered)}) · elegida entre ${s.full} que calzan enteras`
        : `\n    recibe: ${labels(s.fit.covered) || '—'}${s.fit.missing.length ? ` · falta (agrégalo tú): ${labels(s.fit.missing)}` : ''}`
      : ''
    const size = s.size && s.size > p.loc ? ` (${s.size} con sus dependencias)` : ''
    if (opts.added) lines.push(`- ${s.slot.label}: ${p.id}${p.fixed ? ' (contenido fijo)' : ''}${fit}`)
    else if (opts.base) {
      const usage = p.usage.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('import ')).join(' ')
      lines.push(`- ${s.slot.label}: ${p.id} · ${p.loc} líneas${size}${p.fixed ? ' · contenido fijo (se edita en su archivo)' : ''}${rulesNote(p)}${fit}\n    uso: ${usage.slice(0, 220)}${p.props.length ? `\n    props: ${p.props.join(', ').slice(0, 260)}` : ''}`)
    } else lines.push(`- ${s.slot.label}: ${pieceLine(s.pick)}${size}${fit}${alts ? `\n    alternativas: ${alts}` : ''}`)
  }
  if (pl.alreadyThere.length) lines.push(`Ya existen en el proyecto (se saltan): ${pl.alreadyThere.join(', ')}`)
  if (pl.optional?.length) lines.push(`También suelen llevar (no propuestas, pídelas si las quieres): ${pl.optional.map((o) => o.label).join(', ')}`)
  if (bases.length) {
    lines.push('', 'Bases para partir (apps/plantillas del catálogo):')
    for (const b of bases) lines.push(`- ${b.app.r} — ${b.app.d.slice(0, 110)} · ${b.app.l ?? 'sin licencia'} · ★${b.app.st} · ${b.app.t}${b.why.length ? ` · ${b.why.join(', ')}` : ''}\n    ${cloneCommand(b.app)}`)
  }
  const picks = pl.slots.filter((s) => s.pick).map((s) => s.pick!.piece)
  const ids = picks.map((p) => p.id)
  // pedidos chicos: el uso de cada pieza va aquí mismo, así no hace falta puzel_show
  if (picks.length && picks.length <= 3 && !opts.added && !opts.base) lines.push('', 'Uso:', ...picks.map((p) => p.usage))
  if (ids.length && !opts.added)
    lines.push('', `Encaja de una sola vez solo las que vas a usar tal cual o por props: puzel_add con sus ids (de ${JSON.stringify(ids)}). Las que reescribirías, no las agregues: escríbelas tú.`)
  return clip(lines.join('\n'))
}

export function formatBase(request: string, hits: BaseHit[]): string {
  if (!hits.length) return `Sin bases en el catálogo para «${request}».`
  return clip([`Bases para «${request}»:`, ...hits.map((b, k) => `${k + 1}. ${b.app.r} (${b.app.k}) — ${b.app.d.slice(0, 140)}\n   ${b.app.l ?? 'sin licencia'} · ★${b.app.st} · puntaje ${b.app.sc} · ${b.app.t} · stack: ${b.app.s.join(', ')}\n   ${cloneCommand(b.app)}`)].join('\n'))
}

export function formatAdd(r: AddResult, wrote: boolean, extra: { install?: string; fit?: string } = {}): string {
  const lines: string[] = []
  if (r.scaffolded && wrote) lines.push(`Proyecto creado: Vite + React + TypeScript + Tailwind v4, alias @/ → src. ${r.added.length ? 'Edita src/page.tsx (ya importa las piezas) y agrega lo que falte.' : 'Escribe la app en src/page.tsx; las piezas se encajan con puzel_add.'}`)
  if (r.router && wrote) lines.push('React Router instalado: main.tsx ya envuelve la app en <BrowserRouter>; define <Routes>/<Route> en src/page.tsx (no lo instales de nuevo).')
  if (r.added.length) lines.push(`${wrote ? 'Encajadas' : 'Se encajarían'}: ${r.added.join(', ')}${r.transitive.length ? ` (+ dependencias: ${r.transitive.join(', ')})` : ''}`)
  for (const s of r.skipped) lines.push(`Saltada ${s.id}: ${s.reason}`)
  // solo cuántos: la lista de rutas no le sirve al modelo y se relee en cada turno
  if (r.written.length) lines.push(`${wrote ? 'Archivos escritos' : 'Archivos'}: ${r.written.length}${r.scaffolded ? '' : ' (en components/ y lib/)'}`)
  if (r.existing.length) lines.push(`Ya existían (no se tocaron): ${r.existing.length}`)
  if (extra.install) lines.push(extra.install)
  else if (r.install) lines.push(`Instala: ${r.install}`)
  if (r.css?.imported) lines.push(`CSS: ${r.css.file} importado en ${r.css.imported}.`)
  else if (r.css) lines.push(`CSS: ${r.css.hint}`)
  if (extra.fit) lines.push(extra.fit)
  if (r.usage.length) lines.push('Uso (no abras los archivos de las piezas):', ...r.usage)
  for (const w of r.warnings) lines.push(`Aviso: ${w}`)
  return clip(lines.join('\n') || 'Nada que encajar.')
}
