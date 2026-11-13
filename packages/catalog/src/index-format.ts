/**
 * Constantes y formato del índice compacto (data/apps/index.json).
 * Sin dependencias (ni zod): lo importa también la UI de /apps con `import type`/constantes.
 */

/** Tipos de repo que indexamos. */
export const KINDS = ['app', 'template', 'boilerplate', 'example'] as const
export const PLATFORMS = ['web', 'ios', 'android', 'desktop', 'cli', 'server'] as const
export const TIERS = ['T0', 'T1', 'T2', 'T3'] as const
export const SOURCES = [
  'awesome-selfhosted',
  'github-search',
  'awesome-react-native',
  'awesome-flutter',
  'awesome-saas-boilerplates',
  'awesome-electron',
  'awesome-tauri',
  'awesome-nextjs',
  'awesome-vue',
  'awesome-sveltekit',
  'open-source-ios-apps',
  'realworld',
  'todomvc',
  'official-examples',
  'curated',
  'top',
] as const

export type Kind = (typeof KINDS)[number]
export type Platform = (typeof PLATFORMS)[number]
export type Tier = (typeof TIERS)[number]
export type SourceName = (typeof SOURCES)[number]
export type CiState = 'success' | 'pending' | 'failure' | 'none'

/** Orden fijo de los componentes del score (index.json guarda el desglose como arreglo). */
export const SCORE_KEYS = ['stars', 'recency', 'scorecard', 'ci', 'license', 'forks', 'releases', 'securityPolicy', 'dependencyBot', 'vulns'] as const
export type ScoreKey = (typeof SCORE_KEYS)[number]
/** Máximo de cada componente (vulns es penalización: mínimo −10). */
export const SCORE_MAX: Record<ScoreKey, number> = { stars: 25, recency: 20, scorecard: 15, ci: 10, license: 10, forks: 5, releases: 5, securityPolicy: 5, dependencyBot: 5, vulns: -10 }

/**
 * Fila compacta del índice. Claves cortas para que ~5.000 repos pesen poco
 * (la UI la descarga entera y filtra en memoria).
 */
export interface IndexRow {
  id: string
  /** owner/repo */
  r: string
  /** descripción (≤ 240 caracteres) */
  d: string
  /** homepage */
  h: string | null
  k: Kind
  p: Platform[]
  /** categorías */
  c: string[]
  /** stack detectado */
  s: string[]
  /** licencia SPDX */
  l: string | null
  st: number
  fo: number
  /** issues abiertos */
  is: number
  /** último push (YYYY-MM-DD) */
  pu: string
  /** creado (YYYY-MM-DD) */
  cr: string | null
  lang: string | null
  /** último release (tag) */
  rel: string | null
  /** score 0–100 */
  sc: number
  t: Tier
  top: 0 | 1
  /** nota del top curado (español) */
  n?: string
  ci: CiState
  sec: { pol: 0 | 1; bot: 'dependabot' | 'renovate' | 'none'; ssf: number | null }
  /** verificación T2: ok, fecha, gestor, SHA (10) */
  v: { ok: boolean; at: string; pm: string; sha: string } | null
  /** SHA fijado para clonar (top.yml) o HEAD registrado (10 primeros) */
  sha: string | null
  src: SourceName[]
  /** desglose del score en el orden de SCORE_KEYS */
  sb: number[]
}

export interface CatalogStats {
  discovered: number
  enriched: number
  notFound: number
  excluded: Record<string, number>
  indexed: number
  /** YAML individuales escritos (T1+, top y verificados) */
  yaml: number
  tiers: Record<Tier, number>
  kinds: Record<string, number>
  bySource: Record<string, number>
}

export interface IndexFile {
  /** versión del formato */
  v: 2
  generatedAt: string
  stats: CatalogStats
  rows: IndexRow[]
}
