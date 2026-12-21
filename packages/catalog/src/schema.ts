import { z } from 'zod'

import { KINDS, PLATFORMS, SOURCES, TIERS } from './index-format'

export * from './index-format'

export const CiStateSchema = z.enum(['success', 'pending', 'failure', 'none'])

export const VerifyResult = z.object({
  /** Fecha ISO de la verificación. */
  at: z.string(),
  sha: z.string(),
  /** Cómo se intentó: gestor detectado + estrategia. */
  packageManager: z.enum(['pnpm', 'npm', 'yarn', 'bun', 'none']),
  strategy: z.enum(['node', 'docker-compose', 'go', 'cargo', 'dotnet', 'none']),
  sandbox: z.enum(['docker', 'host']),
  installOk: z.boolean().nullable(),
  buildOk: z.boolean().nullable(),
  composeOk: z.boolean().nullable(),
  /** `npm test` (o equivalente) si existe un script real; informativo, no bloquea T2. */
  testOk: z.boolean().nullable().optional(),
  /** `docker compose up --wait` + health check (solo con --compose-up). */
  composeHealthy: z.boolean().nullable().optional(),
  durationSec: z.number(),
  /** Escáneres: null = herramienta no disponible en PATH. */
  scans: z.object({
    osv: z.object({
      ran: z.boolean(),
      vulns: z.number().nullable(),
      /** Críticas (CVSS ≥ 9) con su estado de revisión (data/osv-reviews.yml). */
      criticals: z
        .array(z.object({ id: z.string(), pkg: z.string(), version: z.string(), source: z.string(), status: z.enum(['pendiente', 'falso-positivo', 'real']) }))
        .optional(),
      note: z.string().optional(),
    }),
    gitleaks: z.object({ ran: z.boolean(), leaks: z.number().nullable(), note: z.string().optional() }),
    /** Semgrep (reglas p/default, sin métricas): hallazgos de severidad ERROR fuera de tests/ejemplos. */
    semgrep: z
      .object({
        ran: z.boolean(),
        /** ERROR pendientes (los revisados a mano no cuentan). */
        findings: z.number().nullable(),
        reviewed: z.number().optional(),
        /** Detalle de cada ERROR: regla, archivo, línea y huella del archivo y la posición (para revisarlos en data/semgrep-reviews.yml). */
        errors: z
          .array(z.object({ rule: z.string(), path: z.string(), line: z.number(), hash: z.string(), reviewed: z.boolean(), status: z.enum(['pendiente', 'falso-positivo', 'real']).optional() }))
          .optional(),
        note: z.string().optional(),
      })
      .optional(),
  }),
  /** T2 solo si compila (o compose válido) y ningún escáner encontró problemas. */
  tier: z.enum(['T1', 'T2']).nullable(),
  /** Problemas REALES revisados a mano que no bloquean T2 («verificado con observaciones»). */
  observations: z.array(z.object({ kind: z.enum(['semgrep', 'osv']), ref: z.string(), detail: z.string() })).optional(),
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
    /** OSV (SBOM de GitHub → querybatch): vulnerabilidades conocidas en versiones exactas de dependencias. */
    osv: z
      .object({ critical: z.number().int(), criticalUnfixed: z.number().int().optional(), high: z.number().int(), total: z.number().int(), deps: z.number().int(), date: z.string() })
      .nullable()
      .optional(),
  }),
  ci: z.object({ state: CiStateSchema }),
  verify: VerifyResult.nullable(),
  score: z.number().min(0).max(100),
  scoreBreakdown: z.record(z.string(), z.number()),
  tier: z.enum(TIERS),
  top: z.boolean(),
  /**
   * Lo que pide para usarla (IA que corre en tu computador): tarjeta gráfica y modelos de varios GB que el programa baja
   * al usarlo. El repo en sí pesa poco. Solo una nota tranquila en su tarjeta, sin frenar la descarga.
   */
  necesita: z.array(z.enum(['tarjeta-grafica', 'modelos-grandes'])).optional(),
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
