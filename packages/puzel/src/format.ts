/**
 * Texto compacto de cada respuesta de Puzel. Lo lee un modelo: cada línea vale tokens, así que va lo justo para
 * decidir y nada de código de las piezas. Cada respuesta se corta a ~1,5 k tokens (≈6.000 caracteres).
 */
import type { AddResult } from './add'
import { cloneCommand, type BaseHit } from './base'
import { t } from './idioma'
import type { Plan } from './plan'
import { RULE_LABEL, type RuleId } from './rules'
import { FIELD_LABEL, type Field } from './lexicon'
import type { Hit } from './search'
import type { Fingerprint, Piece } from './types'

export const MAX_CHARS = 6000

export function clip(text: string, max = MAX_CHARS): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return cut.slice(0, cut.lastIndexOf('\n')) + '\n' + t('cli-3.formato.recortado')
}

/** « · falla: tema, latencia» (reglas de calidad de código que no cumple). */
export const rulesNote = (p: Pick<Piece, 'rules'>) => (p.rules?.length ? ` · ${t('cli-3.formato.falla')}: ${p.rules.map((r) => RULE_LABEL[r as RuleId] ?? r).join(', ')}` : '')

const lic = (p: Piece) => (p.licenseKind === 'permissive' ? p.license : `${p.license} · ${p.licenseKind === 'attribution' ? t('cli-3.comun.atribucion') : t('cli-3.comun.restringida')}`)

export function pieceLine(h: Hit, k?: number): string {
  const p = h.piece
  const deps = p.deps.length ? ` · ${t('cli-3.formato.deps')} ${p.deps.join(', ')}` : ''
  const miss = h.missingDeps.length ? ` (${t('cli-3.formato.faltan')} ${h.missingDeps.join(', ')})` : ''
  const vars = h.variants ? ` · +${h.variants} ${t('cli-3.formato.variantes')}${h.alternatives.length ? ` (${h.alternatives.join(', ')})` : ''}` : ''
  const fixed = p.fixed ? ` · ${t('cli-3.comun.contenido_fijo')}` : ''
  return `${k != null ? `${k}. ` : ''}${p.id} — ${p.title} (${p.libraryTitle} · ${lic(p)}) · ${t('cli-3.comun.calidad')} ${p.quality} · ${p.loc} ${t('cli-3.comun.lineas')}${fixed}${rulesNote(p)}${deps}${miss}${vars}`
}

export function formatFind(query: string, hits: Hit[]): string {
  if (!hits.length) return t('cli-3.formato.sin_piezas', { query })
  return clip([t('cli-3.formato.piezas_para', { query }), ...hits.map((h, k) => pieceLine(h, k + 1))].join('\n'))
}

export function formatPiece(p: Piece): string {
  return clip(
    [
      `${p.id} — ${p.title} (${p.libraryTitle} · ${lic(p)})`,
      p.description && `${t('cli-3.formato.que_es')} ${p.description}`,
      `${t('cli-3.formato.categorias')} ${p.categories.join(', ')}${p.tags.length ? ` · ${t('cli-3.formato.etiquetas')} ${p.tags.slice(0, 6).join(', ')}` : ''}`,
      `${t('cli-3.formato.runtime')} ${p.runtime} · ${t('cli-3.formato.estilos')} ${p.styling} · ${p.loc} ${t('cli-3.comun.lineas')} · ${t('cli-3.comun.calidad')} ${p.quality}`,
      p.deps.length ? `${t('cli-3.formato.dependencias_npm')} ${p.deps.join(', ')}` : t('cli-3.formato.sin_dependencias_npm'),
      p.pieceDeps.length && `${t('cli-3.formato.trae_ademas')} ${p.pieceDeps.join(', ')}`,
      p.props.length ? `${t('cli-3.formato.props')} ${p.props.join(', ')}` : p.fixed ? t('cli-3.formato.contenido_fijo_props') : t('cli-3.formato.sin_props'),
      t('cli-3.comun.uso'),
      p.usage,
    ]
      .filter(Boolean)
      .join('\n'),
  )
}

export function formatScan(fp: Fingerprint): string {
  if (!fp.exists || fp.framework === 'none')
    return [t('cli-3.formato.proyecto_nuevo', { dir: fp.dir }), t('cli-3.formato.sugerencia_scan'), ...fp.notes].join('\n')
  return clip(
    [
      t('cli-3.formato.proyecto', { dir: fp.dir }),
      `${t('cli-3.formato.stack')} ${fp.framework} · ${fp.runtime ?? t('cli-3.formato.sin_react')} · ${fp.typescript ? 'TypeScript' : 'JavaScript'} · Tailwind ${fp.tailwind ?? t('cli-3.comun.no')} · shadcn ${fp.shadcn ? t('cli-3.formato.si') : t('cli-3.comun.no')} · ${t('cli-3.formato.alias')} ${fp.alias ? `→ ${fp.alias}` : t('cli-3.comun.no')}`,
      `${t('cli-3.formato.dependencias', { n: fp.deps.length })} ${fp.deps.slice(0, 40).join(', ')}${fp.deps.length > 40 ? ', …' : ''}`,
      fp.routes.length ? `${t('cli-3.formato.rutas_paginas')} ${fp.routes.slice(0, 20).join(', ')}` : `${t('cli-3.formato.rutas_paginas')} ${t('cli-3.formato.rutas_ninguna')}`,
      fp.components.length ? `${t('cli-3.formato.componentes_propios')} ${fp.components.slice(0, 40).join(', ')}` : '',
      fp.installed.length ? `${t('cli-3.formato.piezas_instaladas')} ${fp.installed.join(', ')}` : '',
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
  if (!pl.slots.length && !bases.length) return t('cli-3.formato.no_reconozco', { request })
  const lines = [`${t('cli-3.formato.puzzle_de', { texto: request.length > 140 ? `${request.slice(0, 140)}…` : request })}${pl.blueprints.length ? ` (${pl.blueprints.join(' + ')})` : ''}:`]
  if (pl.kit) lines.push(t('cli-3.formato.kit_coherente', { lib: pl.kit.library, n: pl.kit.covers }))
  for (const s of pl.slots) {
    if (!s.pick) {
      const why = s.fit?.none ? t('cli-3.formato.ninguna_pieza', { campos: labels(s.fit.missing) }) : s.reason ? t('cli-3.formato.razon', { razon: s.reason }) : s.taken ? t('cli-3.formato.ya_llena_otra') : ''
      lines.push(`- ${s.slot.label}: ${t('cli-3.formato.sin_pieza')}${why}`)
      continue
    }
    const p = s.pick.piece
    const alts = s.alternatives.map((a) => a.piece.id).join(', ')
    const fit = s.fit
      ? s.full && !s.fit.missing.length
        ? `\n    ${t('cli-3.formato.recibe_todo', { campos: labels(s.fit.covered), n: s.full })}`
        : `\n    ${t('cli-3.formato.recibe', { campos: labels(s.fit.covered) || '—' })}${s.fit.missing.length ? ` · ${t('cli-3.formato.falta_agregar', { campos: labels(s.fit.missing) })}` : ''}`
      : ''
    const size = s.size && s.size > p.loc ? ` (${t('cli-3.formato.con_dependencias', { n: s.size })})` : ''
    if (opts.added) lines.push(`- ${s.slot.label}: ${p.id}${p.fixed ? ` ${t('cli-3.formato.contenido_fijo_corto')}` : ''}${fit}`)
    else if (opts.base) {
      const usage = p.usage.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('import ')).join(' ')
      lines.push(`- ${s.slot.label}: ${p.id} · ${p.loc} ${t('cli-3.comun.lineas')}${size}${p.fixed ? ` · ${t('cli-3.comun.contenido_fijo')}` : ''}${rulesNote(p)}${fit}\n    ${t('cli-3.formato.uso_minusculas')} ${usage.slice(0, 220)}${p.props.length ? `\n    props: ${p.props.join(', ').slice(0, 260)}` : ''}`)
    } else lines.push(`- ${s.slot.label}: ${pieceLine(s.pick)}${size}${fit}${alts ? `\n    ${t('cli-3.formato.alternativas')} ${alts}` : ''}`)
  }
  if (pl.alreadyThere.length) lines.push(t('cli-3.formato.ya_existen', { ids: pl.alreadyThere.join(', ') }))
  if (pl.optional?.length) lines.push(t('cli-3.formato.tambien_suelen', { labels: pl.optional.map((o) => o.label).join(', ') }))
  if (bases.length) {
    lines.push('', t('cli-3.formato.bases_partir'))
    for (const b of bases) lines.push(`- ${b.app.r} — ${b.app.d.slice(0, 110)} · ${b.app.l ?? t('cli-3.comun.sin_licencia')} · ★${b.app.st} · ${b.app.t}${b.why.length ? ` · ${b.why.join(', ')}` : ''}\n    ${cloneCommand(b.app)}`)
  }
  const picks = pl.slots.filter((s) => s.pick).map((s) => s.pick!.piece)
  const ids = picks.map((p) => p.id)
  // pedidos chicos: el uso de cada pieza va aquí mismo, así no hace falta puzel_show
  if (picks.length && picks.length <= 3 && !opts.added && !opts.base) lines.push('', t('cli-3.comun.uso'), ...picks.map((p) => p.usage))
  if (ids.length && !opts.added)
    lines.push('', t('cli-3.formato.encaja_unica', { ids: JSON.stringify(ids) }))
  return clip(lines.join('\n'))
}

export function formatBase(request: string, hits: BaseHit[]): string {
  if (!hits.length) return t('cli-3.formato.sin_bases', { request })
  return clip([t('cli-3.formato.bases_para', { request }), ...hits.map((b, k) => `${k + 1}. ${b.app.r} (${b.app.k}) — ${b.app.d.slice(0, 140)}\n   ${b.app.l ?? t('cli-3.comun.sin_licencia')} · ★${b.app.st} · ${t('cli-3.formato.puntaje')} ${b.app.sc} · ${b.app.t} · ${t('cli-3.formato.stack_lista')} ${b.app.s.join(', ')}\n   ${cloneCommand(b.app)}`)].join('\n'))
}

export function formatAdd(r: AddResult, wrote: boolean, extra: { install?: string; fit?: string } = {}): string {
  const lines: string[] = []
  if (r.scaffolded && wrote) lines.push(`${t('cli-3.formato.proyecto_creado')} ${r.added.length ? t('cli-3.formato.edita_pagina') : t('cli-3.formato.escribe_app')}`)
  if (r.router && wrote) lines.push(t('cli-3.formato.router_instalado'))
  if (r.added.length) lines.push(`${wrote ? t('cli-3.formato.encajadas') : t('cli-3.formato.se_encajarian')}: ${r.added.join(', ')}${r.transitive.length ? ` ${t('cli-3.formato.con_dependencias_lista', { ids: r.transitive.join(', ') })}` : ''}`)
  for (const s of r.skipped) lines.push(t('cli-3.formato.saltada', { id: s.id, reason: s.reason }))
  // solo cuántos: la lista de rutas no le sirve al modelo y se relee en cada turno
  if (r.written.length) lines.push(`${wrote ? t('cli-3.formato.archivos_escritos') : t('cli-3.formato.archivos')}: ${r.written.length}${r.scaffolded ? '' : ` ${t('cli-3.formato.en_components')}`}`)
  if (r.existing.length) lines.push(t('cli-3.formato.ya_existian', { n: r.existing.length }))
  if (extra.install) lines.push(extra.install)
  else if (r.install) lines.push(t('cli-3.formato.instala', { cmd: r.install }))
  if (r.css?.imported) lines.push(t('cli-3.formato.css_importado', { file: r.css.file, path: r.css.imported }))
  else if (r.css) lines.push(t('cli-3.formato.css_hint', { hint: r.css.hint }))
  if (extra.fit) lines.push(extra.fit)
  if (r.usage.length) lines.push(t('cli-3.formato.uso_no_abrir'), ...r.usage)
  for (const w of r.warnings) lines.push(t('cli-3.formato.aviso', { msg: w }))
  return clip(lines.join('\n') || t('cli-3.formato.nada_encajar'))
}
