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
  // bases de todo tipo (plan, sección 7)
  'awesome-ai-agents',
  'awesome-embedded',
  'awesome-reversing',
  'awesome-categorias',
] as const

/** Solo estos tiers se pueden mostrar como "verificado" (T2 = compila en sandbox + escáneres limpios; T3 = además revisión manual). */
export const VERIFIED_TIERS = ['T2', 'T3'] as const
/** Etiquetas en español para la UI. T0/T1 NO son verificaciones: son índice y filtro automático por puntaje. */
export const TIER_LABELS: Record<(typeof TIERS)[number], { label: string; hint: string; verified: boolean }> = {
  T0: { label: 'Indexado', hint: 'Pasa las exclusiones duras (licencia, actividad, ≥50★); sin más garantías.', verified: false },
  T1: { label: 'Filtrado', hint: 'Puntaje ≥ 60 (estrellas, recencia, Scorecard, CI, licencia, vulnerabilidades). Automático, no verificado.', verified: false },
  T2: { label: 'Verificado (compila)', hint: 'Clonado en SHA fijo, instala y compila en sandbox; osv-scanner y gitleaks sin hallazgos bloqueantes.', verified: true },
  T3: { label: 'Verificado (revisado)', hint: 'T2 + revisión manual del código.', verified: true },
}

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
  /**
   * seguridad: política, bot de dependencias, OpenSSF Scorecard y (opcional, agregado en fase A)
   * `osv` = [críticas, altas] según OSV sobre el SBOM de GitHub; ausente/null = sin datos.
   */
  sec: { pol: 0 | 1; bot: 'dependabot' | 'renovate' | 'none'; ssf: number | null; osv?: [number, number] | null }
  /**
   * verificación T2: ok, fecha, gestor, SHA (10). `ob` = problemas REALES revisados a mano que no bloquean
   * («verificado con observaciones»): tipo (semgrep/osv), referencia y explicación.
   */
  v: { ok: boolean; at: string; pm: string; sha: string; ob?: { k: 'semgrep' | 'osv'; r: string; d: string }[] } | null
  /** SHA fijado para clonar (top.yml) o HEAD registrado (10 primeros) */
  sha: string | null
  src: SourceName[]
  /** desglose del score en el orden de SCORE_KEYS */
  sb: number[]
  /** lo que pide para usarla: tarjeta gráfica y modelos grandes que baja al usarla (solo IA en tu computador) */
  nx?: ('tarjeta-grafica' | 'modelos-grandes')[]
  /** qué hace, en español simple (solo los «programas de base»: src/programas-base.ts) */
  es?: string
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

/**
 * data/apps/examples.json — ejemplos oficiales dentro de monorepos (vercel/next.js/examples,
 * expo/examples, supabase/supabase/examples). Archivo APARTE de index.json (no cambia su formato v2):
 * cada fila es una carpeta, no un repo, así que no tiene score/tier propios (hereda licencia del repo).
 * Se clona con sparse-checkout si hace falta; no son "verificados".
 */
export interface ExampleRow {
  /** `<owner>__<repo>--<ruta-slug>` */
  id: string
  /** owner/repo del monorepo */
  r: string
  /** ruta dentro del repo */
  path: string
  /** nombre de la carpeta */
  n: string
  /** URL a la carpeta en GitHub */
  u: string
  /** licencia SPDX del monorepo */
  l: string | null
  /** stack aproximado (por nombre) */
  s: string[]
  /** fecha de descubrimiento (YYYY-MM-DD) */
  at: string
}

export interface ExamplesFile {
  v: 1
  generatedAt: string
  /** cantidad por monorepo */
  perRepo: Record<string, number>
  rows: ExampleRow[]
}
