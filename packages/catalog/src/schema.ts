import { z } from 'zod'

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

export const CiState = z.enum(['success', 'pending', 'failure', 'none'])
export type CiState = z.infer<typeof CiState>

export const VerifyResult = z.object({
  /** Fecha ISO de la verificación. */
  at: z.string(),
  sha: z.string(),
  /** Cómo se intentó: gestor detectado + estrategia. */
  packageManager: z.enum(['pnpm', 'npm', 'yarn', 'bun', 'none']),
  strategy: z.enum(['node', 'docker-compose', 'none']),
  sandbox: z.enum(['docker', 'host']),
  installOk: z.boolean().nullable(),
  buildOk: z.boolean().nullable(),
  composeOk: z.boolean().nullable(),
  durationSec: z.number(),
  /** Escáneres: null = herramienta no disponible en PATH. */
  scans: z.object({
    osv: z.object({ ran: z.boolean(), vulns: z.number().nullable(), note: z.string().optional() }),
    gitleaks: z.object({ ran: z.boolean(), leaks: z.number().nullable(), note: z.string().optional() }),
  }),
  /** T2 solo si compila (o compose válido) y ningún escáner encontró problemas. */
  tier: z.enum(['T1', 'T2']).nullable(),
  log: z.string().optional(),
})
export type VerifyResult = z.infer<typeof VerifyResult>

export const AppEntry = z.object({
  /** `<owner>__<repo>` en minúsculas (también nombre del archivo YAML). */
  id: z.string().regex(/^[a-z0-9._-]+__[a-z0-9._-]+$/),
  name: z.string(),
  owner: z.string(),
  repo: z.string(),
  url: z.url(),
  homepage: z.string().nullable(),
  description: z.string().nullable(),
  kind: z.enum(KINDS),
  platforms: z.array(z.enum(PLATFORMS)),
  categories: z.array(z.string()),
  stack: z.array(z.string()),
  license: z.string().nullable(),
  sources: z.array(z.enum(SOURCES)).min(1),
  metrics: z.object({
    stars: z.number().int(),
    forks: z.number().int(),
    openIssues: z.number().int(),
    pushedAt: z.string(),
    createdAt: z.string().nullable(),
    primaryLanguage: z.string().nullable(),
    languages: z.array(z.string()),
    latestRelease: z.object({ tag: z.string(), publishedAt: z.string().nullable() }).nullable(),
    defaultBranch: z.string().nullable(),
    headSha: z.string().nullable(),
    isTemplate: z.boolean(),
    topics: z.array(z.string()),
  }),
  security: z.object({
    securityPolicy: z.boolean(),
    dependencyBot: z.enum(['dependabot', 'renovate', 'none']),
    /** OpenSSF Scorecard (0–10) o null si no hay datos. */
    scorecard: z.number().nullable(),
    scorecardDate: z.string().nullable(),
    /** Puntaje del check "Vulnerabilities" de Scorecard (10 = sin vulnerabilidades conocidas). */
    scorecardVulns: z.number().nullable(),
  }),
  ci: z.object({ state: CiState }),
  verify: VerifyResult.nullable(),
  score: z.number().min(0).max(100),
  scoreBreakdown: z.record(z.string(), z.number()),
  tier: z.enum(TIERS),
  top: z.boolean(),
  updatedAt: z.string(),
})
export type AppEntry = z.infer<typeof AppEntry>

/** Entrada de data/apps/top.yml (lista curada, SHA fijado). */
export const TopEntry = z.object({
  id: z.string(),
  repo: z.string().regex(/^[^/\s]+\/[^/\s]+$/),
  sha: z.string().regex(/^[0-9a-f]{40}$/).nullable(),
  platforms: z.array(z.enum(PLATFORMS)).optional(),
  note: z.string().optional(),
  /** Revisión manual (T3). Solo se pone a mano después de revisar el código. */
  reviewed: z.object({ by: z.string(), at: z.string(), notes: z.string().optional() }).optional(),
})
export type TopEntry = z.infer<typeof TopEntry>
export const TopFile = z.object({ pinnedAt: z.string().nullable(), apps: z.array(TopEntry) })
export type TopFile = z.infer<typeof TopFile>

/** Formato compacto del índice para la UI (data/apps/index.json). */
export interface IndexRow {
  id: string
  /** owner/repo */
  r: string
  d: string
  h: string | null
  k: Kind
  p: Platform[]
  c: string[]
  s: string[]
  l: string | null
  st: number
  fo: number
  is: number
  /** pushedAt ISO (fecha) */
  pu: string
  cr: string | null
  lang: string | null
  rel: string | null
  sc: number
  t: Tier
  top: 0 | 1
  ci: CiState
  sec: { pol: 0 | 1; bot: 'dependabot' | 'renovate' | 'none'; ssf: number | null }
  v: { ok: boolean; at: string; pm: string } | null
  src: SourceName[]
  sb: Record<string, number>
}

export interface IndexFile {
  generatedAt: string
  stats: CatalogStats
  rows: IndexRow[]
}

export interface CatalogStats {
  discovered: number
  enriched: number
  notFound: number
  excluded: Record<string, number>
  indexed: number
  tiers: Record<Tier, number>
  kinds: Record<string, number>
  bySource: Record<string, number>
}
