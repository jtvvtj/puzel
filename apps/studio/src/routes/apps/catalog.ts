/**
 * Lógica pura del catálogo de apps (/apps): etiquetas, grupos de plataforma y licencia,
 * saneo de enlaces, filtros y orden. Sin React, para poder testearla.
 */
import type { IndexRow, Kind, Platform, ScoreKey, Tier } from '../../../../../packages/catalog/src/index-format'
import { SCORE_KEYS, SCORE_MAX } from '../../../../../packages/catalog/src/index-format'
import type { AvisoMarca } from '../../../../../packages/catalog/src/revision-semanal'
import { locale } from '@/lib/idioma'

export const KIND_LABELS: Record<Kind, string> = { app: 'App', template: 'Template', boilerplate: 'Boilerplate', example: 'Ejemplo' }

export const TIER_INFO: Record<Tier, { label: string; short: string; hint: string }> = {
  T0: { label: 'Indexado', short: 'T0', hint: 'Encontrado y medido, pero no pasa el filtro automático (score < 60). Revísalo tú antes de usarlo.' },
  T1: { label: 'Auto-filtrado', short: 'T1', hint: 'Score ≥ 60: activo, con licencia y sin señales graves. NO se ha compilado ni auditado.' },
  T2: { label: 'Verificado', short: 'T2', hint: 'Compilado de verdad (install/build) y sin hallazgos en osv-scanner/gitleaks en el SHA fijado.' },
  T3: { label: 'Verificado · revisado a mano', short: 'T3', hint: 'Verificado automáticamente y además revisado manualmente.' },
}
export const isVerified = (t: Tier) => t === 'T2' || t === 'T3'

export const SCORE_LABELS: Record<ScoreKey, string> = {
  stars: 'Estrellas',
  recency: 'Actividad reciente',
  scorecard: 'OpenSSF Scorecard',
  ci: 'CI en verde',
  license: 'Licencia OSI',
  forks: 'Forks',
  releases: 'Releases',
  securityPolicy: 'Política de seguridad',
  dependencyBot: 'Bot de dependencias',
  vulns: 'Vulnerabilidades',
}

/** Desglose del score en el orden de SCORE_KEYS (vulns es penalización ≤ 0). */
export function scoreBreakdown(r: Pick<IndexRow, 'sb'>): { key: ScoreKey; label: string; value: number; max: number }[] {
  return SCORE_KEYS.map((key, i) => ({ key, label: SCORE_LABELS[key], value: Math.round((r.sb[i] ?? 0) * 10) / 10, max: SCORE_MAX[key] }))
}

// ---------------------------------------------------------------- plataforma

export type PlatformGroup = 'web' | 'mobile' | 'desktop' | 'server' | 'cli'
export const PLATFORM_GROUPS: Record<PlatformGroup, { label: string; match: Platform[] }> = {
  web: { label: 'Web', match: ['web'] },
  mobile: { label: 'Móvil', match: ['ios', 'android'] },
  desktop: { label: 'Escritorio', match: ['desktop'] },
  server: { label: 'Servidor', match: ['server'] },
  cli: { label: 'CLI', match: ['cli'] },
}
export const platformGroupsOf = (p: Platform[]): PlatformGroup[] =>
  (Object.keys(PLATFORM_GROUPS) as PlatformGroup[]).filter((g) => PLATFORM_GROUPS[g].match.some((m) => p.includes(m)))

// ---------------------------------------------------------------- licencia

export type LicenseFamily = 'permissive' | 'weak' | 'copyleft' | 'network' | 'other'
export const LICENSE_FAMILIES: Record<LicenseFamily, { label: string; hint: string }> = {
  permissive: { label: 'Permisiva', hint: 'MIT, Apache, BSD, ISC, Unlicense, CC0…: uso comercial libre con atribución.' },
  weak: { label: 'Copyleft débil', hint: 'MPL, LGPL, EPL: los cambios a esos archivos se comparten.' },
  copyleft: { label: 'Copyleft (GPL)', hint: 'GPL: si distribuyes, tu código derivado también es GPL.' },
  network: { label: 'Copyleft de red (AGPL)', hint: 'AGPL/SSPL: también obliga si lo ofreces como servicio web.' },
  other: { label: 'Otra / sin aserción', hint: 'NOASSERTION o licencia no estándar: lee el LICENSE del repo.' },
}
const PERMISSIVE = /^(MIT|MIT-0|Apache-2\.0|BSD-[234]-Clause.*|0BSD|ISC|Unlicense|CC0-1\.0|Zlib|WTFPL|BSL-1\.0|PostgreSQL|Artistic-2\.0|UPL-1\.0|NCSA|X11)$/i
export function licenseFamily(spdx: string | null): LicenseFamily {
  if (!spdx || spdx === 'NOASSERTION' || spdx === 'NONE') return 'other'
  if (PERMISSIVE.test(spdx)) return 'permissive'
  if (/^(AGPL|SSPL)/i.test(spdx)) return 'network'
  if (/^(LGPL|MPL|EPL|EUPL|CDDL|OSL)/i.test(spdx)) return 'weak'
  if (/^GPL/i.test(spdx)) return 'copyleft'
  return 'other'
}

// ---------------------------------------------------------------- enlaces

/** Homepages vienen de datos externos (GitHub/listas): solo http(s), nunca javascript:/data:. */
export function safeHref(u: string | null | undefined): string | null {
  if (!u) return null
  try {
    const p = new URL(u.trim())
    return (p.protocol === 'https:' || p.protocol === 'http:') && p.hostname ? p.href : null
  } catch {
    return null
  }
}
const REPO_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/
/** URL de GitHub solo si `owner/repo` tiene forma válida (evita rutas raras desde datos externos). */
export const repoHref = (r: string): string | null => (REPO_RE.test(r) && !r.includes('..') ? `https://github.com/${r}` : null)
/** Comando de clonado; el id se restringe a caracteres seguros para pegarlo en una shell. */
export const cloneCommand = (id: string): string | null => (/^[A-Za-z0-9._-]+$/.test(id) ? `pnpm apps:clone ${id}` : null)

// ---------------------------------------------------------------- formato

export const fmtNum = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',')}k` : String(n))

/** "hace 3 días", "hace 2 meses"… a partir de YYYY-MM-DD. */
export function relativeDate(iso: string | null, now = Date.now()): string {
  if (!iso) return '—'
  const t = Date.parse(iso)
  if (Number.isNaN(t)) return iso
  const days = Math.max(0, Math.floor((now - t) / 86_400_000))
  if (days === 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 30) return `hace ${days} días`
  const months = Math.floor(days / 30.44)
  if (months < 12) return months === 1 ? 'hace 1 mes' : `hace ${months} meses`
  const years = Math.floor(days / 365.25)
  return years === 1 ? 'hace 1 año' : `hace ${years} años`
}
export type Activity = 'active' | 'recent' | 'slow' | 'stale'
export function activityOf(pu: string, now = Date.now()): Activity {
  const days = (now - Date.parse(pu)) / 86_400_000
  if (Number.isNaN(days)) return 'stale'
  return days <= 30 ? 'active' : days <= 120 ? 'recent' : days <= 365 ? 'slow' : 'stale'
}
export const ACTIVITY_LABELS: Record<Activity, string> = { active: 'Muy activo', recent: 'Activo', slow: 'Poco activo', stale: 'Sin actividad reciente' }

// ---------------------------------------------------------------- filtros y orden

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const haystackOf = (r: IndexRow) => norm(`${r.r} ${r.d} ${r.s.join(' ')} ${r.c.join(' ')} ${r.lang ?? ''} ${r.l ?? ''} ${r.n ?? ''}`)

export type Sort = 'score' | 'stars' | 'recent' | 'forks' | 'newest' | 'name'
export const SORT_LABELS: Record<Sort, string> = {
  score: 'Mejor puntaje',
  stars: 'Más estrellas',
  recent: 'Actividad más reciente',
  forks: 'Más forks',
  newest: 'Más nuevos',
  name: 'Nombre (A–Z)',
}
const SORTERS: Record<Sort, (a: IndexRow, b: IndexRow) => number> = {
  score: (a, b) => b.sc - a.sc || b.st - a.st,
  stars: (a, b) => b.st - a.st,
  recent: (a, b) => b.pu.localeCompare(a.pu) || b.sc - a.sc,
  forks: (a, b) => b.fo - a.fo,
  newest: (a, b) => (b.cr ?? '').localeCompare(a.cr ?? ''),
  name: (a, b) => a.r.localeCompare(b.r, locale(), { sensitivity: 'base' }),
}

export interface Filters {
  q: string
  kinds: Set<string>
  tiers: Set<string>
  stacks: Set<string>
  cats: Set<string>
  plats: Set<string>
  licFamilies: Set<string>
  licenses: Set<string>
  onlyTop: boolean
  minScore: number
  maxScore: number
}
export const emptyFilters = (): Filters => ({
  q: '',
  kinds: new Set(),
  tiers: new Set(),
  stacks: new Set(),
  cats: new Set(),
  plats: new Set(),
  licFamilies: new Set(),
  licenses: new Set(),
  onlyTop: false,
  minScore: 0,
  maxScore: 100,
})
export const activeFilterCount = (f: Filters) =>
  (f.q.trim() ? 1 : 0) +
  f.kinds.size +
  f.tiers.size +
  f.stacks.size +
  f.cats.size +
  f.plats.size +
  f.licFamilies.size +
  f.licenses.size +
  (f.onlyTop ? 1 : 0) +
  (f.minScore > 0 || f.maxScore < 100 ? 1 : 0)

const anyOf = (set: Set<string>, v: readonly string[] | string) => !set.size || (typeof v === 'string' ? set.has(v) : v.some((x) => set.has(x)))

export function filterRows(rows: IndexRow[], f: Filters, sort: Sort, haystack?: Map<string, string>): IndexRow[] {
  const terms = norm(f.q).split(/\s+/).filter(Boolean)
  const out = rows.filter(
    (r) =>
      r.sc >= f.minScore &&
      r.sc <= f.maxScore &&
      (!f.onlyTop || r.top === 1) &&
      anyOf(f.kinds, r.k) &&
      anyOf(f.tiers, r.t) &&
      anyOf(f.stacks, r.s) &&
      anyOf(f.cats, r.c) &&
      anyOf(f.plats, platformGroupsOf(r.p)) &&
      anyOf(f.licFamilies, licenseFamily(r.l)) &&
      anyOf(f.licenses, r.l ?? 'NOASSERTION') &&
      (!terms.length || terms.every((t) => (haystack?.get(r.id) ?? haystackOf(r)).includes(t))),
  )
  return out.sort(SORTERS[sort])
}

/** Conteo de valores (facetas), de mayor a menor. */
export function countValues(rows: IndexRow[], get: (r: IndexRow) => readonly string[] | string | null, n = Infinity): [string, number][] {
  const c = new Map<string, number>()
  for (const r of rows) {
    const v = get(r)
    for (const x of typeof v === 'string' ? [v] : (v ?? [])) c.set(x, (c.get(x) ?? 0) + 1)
  }
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n)
}

/** Las descripciones de GitHub traen shortcodes de emoji (`:rocket:`) que fuera de GitHub se ven como texto: se quitan. */
export const cleanDesc = (d: string) =>
  d
    .replace(/(^|\s):[a-z0-9_+-]{2,40}:(?=\s|$)/gi, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()

// ---------------------------------------------------------------- revisión semanal

/** Avisos de la revisión semanal (data/apps/revision-semanal.json) para una app: no se borra nada del catálogo, solo se dice. */
export function textosMarca(m: AvisoMarca | null | undefined, t: (clave: string, v?: Record<string, string | number>) => string): string[] {
  if (!m) return []
  return [
    ...(m.oculta ? [t('catalogo-inicio.marca.no_responde')] : []),
    ...(m.archivada ? [t('catalogo-inicio.marca.archivada')] : []),
    ...(m.licenciaCambio ? [m.licencia ? t('catalogo-inicio.marca.licencia', { licencia: m.licencia }) : t('catalogo-inicio.marca.sin_licencia')] : []),
  ]
}
