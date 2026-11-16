import type { CiState, Tier } from './schema'

/** Entradas mínimas para calcular exclusiones, score y tier. */
export interface ScoreInput {
  stars: number
  forks: number
  pushedAt: string
  isArchived: boolean
  isFork?: boolean
  isDisabled?: boolean
  license: string | null
  ci: CiState
  securityPolicy: boolean
  dependencyBot: 'dependabot' | 'renovate' | 'none'
  latestReleaseAt: string | null
  hasRelease: boolean
  scorecard: number | null
  /** Check "Vulnerabilities" de Scorecard (0–10; 10 = 0 vulnerabilidades abiertas). */
  scorecardVulns: number | null
  /** Vulnerabilidades críticas conocidas en las dependencias (OSV), si se calcularon. Penalizan el score. */
  criticalVulns?: number | null
  /** Críticas SIN versión corregida publicada (OSV). Exclusión dura: no hay forma de parchearlas. */
  criticalUnfixedVulns?: number | null
  /** Vulnerabilidades altas (OSV), si se calcularon. Con datos OSV la penalización usa OSV en vez de Scorecard. */
  highVulns?: number | null
}

export const MIN_STARS = 50
export const MAX_INACTIVE_DAYS = 548 // ~18 meses
export const T1_MIN_SCORE = 60

/** Licencias OSI permisivas / copyleft reconocidas (SPDX). */
export const PERMISSIVE = new Set(['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'Unlicense', 'MIT-0', 'Zlib', 'BSL-1.0', 'MPL-2.0', 'CC0-1.0', 'UPL-1.0', 'PostgreSQL', 'NCSA', 'Artistic-2.0', 'BlueOak-1.0.0', 'WTFPL', 'EPL-2.0', 'EUPL-1.2'])
export const COPYLEFT = new Set(['GPL-2.0', 'GPL-3.0', 'AGPL-3.0', 'LGPL-2.1', 'LGPL-3.0', 'GPL-2.0-only', 'GPL-3.0-only', 'AGPL-3.0-only', 'GPL-3.0-or-later', 'AGPL-3.0-or-later', 'LGPL-3.0-only', 'OSL-3.0', 'EPL-1.0', 'CDDL-1.0', 'MPL-1.1'])

export type ExclusionReason = 'archived' | 'fork' | 'disabled' | 'no-license' | 'inactive' | 'low-stars' | 'critical-vulns'

export function daysSince(iso: string, now: Date = new Date()): number {
  return Math.max(0, (now.getTime() - new Date(iso).getTime()) / 86_400_000)
}

/** Devuelve la primera razón de exclusión dura, o null si el repo entra al catálogo. */
export function exclusionReason(i: ScoreInput, now: Date = new Date()): ExclusionReason | null {
  if (i.isArchived) return 'archived'
  if (i.isDisabled) return 'disabled'
  if (i.isFork) return 'fork'
  if (!i.license) return 'no-license'
  if (daysSince(i.pushedAt, now) > MAX_INACTIVE_DAYS) return 'inactive'
  if (i.stars < MIN_STARS) return 'low-stars'
  if ((i.criticalUnfixedVulns ?? 0) > 0) return 'critical-vulns'
  return null
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const round1 = (x: number) => Math.round(x * 10) / 10

/** Escala logarítmica: `lo` → 0, `hi` → 1. */
function logScale(v: number, lo: number, hi: number): number {
  if (v <= lo) return 0
  return clamp((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)), 0, 1)
}

export function licensePoints(spdx: string | null): number {
  if (!spdx) return 0
  if (PERMISSIVE.has(spdx)) return 10
  if (COPYLEFT.has(spdx)) return 8
  return 3 // NOASSERTION / "Other": hay archivo de licencia pero no es reconocido
}

export function recencyPoints(days: number): number {
  if (days <= 30) return 20
  if (days <= 90) return 16
  if (days <= 180) return 12
  if (days <= 365) return 7
  if (days <= MAX_INACTIVE_DAYS) return 3
  return 0
}

export function ciPoints(ci: CiState): number {
  return ci === 'success' ? 10 : ci === 'pending' ? 6 : ci === 'failure' ? 2 : 0
}

/**
 * Score 0–100. Componentes (máx.):
 * estrellas 25 · recencia 20 · Scorecard 15 · CI 10 · licencia 10 · forks 5 · releases 5 ·
 * política de seguridad 5 · bot de dependencias 5 · penalización vulnerabilidades −10.
 * Detalle y justificación en docs/catalog.md.
 */
export function computeScore(i: ScoreInput, now: Date = new Date()): { score: number; breakdown: Record<string, number> } {
  const relDays = i.latestReleaseAt ? daysSince(i.latestReleaseAt, now) : null
  const b: Record<string, number> = {
    stars: round1(25 * logScale(i.stars, MIN_STARS, 50_000)),
    recency: recencyPoints(daysSince(i.pushedAt, now)),
    scorecard: i.scorecard == null ? 5 : round1((clamp(i.scorecard, 0, 10) / 10) * 15),
    ci: ciPoints(i.ci),
    license: licensePoints(i.license),
    forks: round1(5 * logScale(i.forks, 5, 5_000)),
    releases: relDays != null && relDays <= 365 ? 5 : i.hasRelease ? 2 : 0,
    securityPolicy: i.securityPolicy ? 5 : 0,
    dependencyBot: i.dependencyBot !== 'none' ? 5 : 0,
    vulns:
      i.criticalVulns != null
        ? -Math.min(10, i.criticalVulns * 5 + (i.highVulns ?? 0))
        : i.scorecardVulns == null
          ? 0
          : -round1(clamp(10 - i.scorecardVulns, 0, 10)),
  }
  const total = Object.values(b).reduce((a, x) => a + x, 0)
  return { score: Math.round(clamp(total, 0, 100)), breakdown: b }
}

export interface TierInput {
  score: number
  /** Resultado de `verify` (T2) si existe y corresponde al SHA vigente. */
  verifiedBuildOk?: boolean | null
  /** Revisión manual registrada en top.yml (T3). */
  reviewed?: boolean
}

/**
 * T0 indexado · T1 score ≥ 60 · T2 compila en sandbox y escáneres sin hallazgos ·
 * T3 revisado a mano (requiere T2). Solo T2/T3 se muestran como "verificado".
 */
export function computeTier(t: TierInput): Tier {
  if (t.verifiedBuildOk) return t.reviewed ? 'T3' : 'T2'
  if (t.score >= T1_MIN_SCORE) return 'T1'
  return 'T0'
}

export const isVerifiedTier = (t: Tier) => t === 'T2' || t === 'T3'
