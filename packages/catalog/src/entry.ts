import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'
import type { EnrichedRepo, ScorecardEntry } from './cache-types'
import type { OsvRepoEntry } from './osv'
import { repoId } from './github'
import { DATA_DIR, P, writeText } from './paths'
import { type AppEntry, AppEntry as AppEntrySchema, type SourceName, TopFile, type TopEntry } from './schema'
import { computeScore, computeTier, type ScoreInput } from './score'
import { detectCategories, detectKind, detectPlatforms, detectStack } from './stack'

export const entryPath = (id: string) => join(DATA_DIR, `${id}.yml`)

export function readEntry(id: string): AppEntry | null {
  const p = entryPath(id)
  if (!existsSync(p)) return null
  const parsed = AppEntrySchema.safeParse(parseYaml(readFileSync(p, 'utf8')))
  return parsed.success ? parsed.data : null
}

export function writeEntry(e: AppEntry): void {
  writeText(entryPath(e.id), stringifyYaml(AppEntrySchema.parse(e), { lineWidth: 0 }))
}

export function readTop(): TopFile {
  if (!existsSync(P.top)) return { pinnedAt: null, apps: [] }
  return TopFile.parse(parseYaml(readFileSync(P.top, 'utf8')))
}

export function writeTop(t: TopFile): void {
  const header = '# Top curado del catálogo: apps de producción y plantillas de referencia.\n# SHA fijado al HEAD al momento de `pnpm --filter @puzel/catalog pin`. `reviewed` (T3) solo a mano.\n'
  writeText(P.top, header + stringifyYaml(TopFile.parse(t), { lineWidth: 0 }))
}

export function scoreInputOf(e: EnrichedRepo, sc: ScorecardEntry | undefined, osv?: OsvRepoEntry | null): ScoreInput {
  return {
    stars: e.stars,
    forks: e.forks,
    pushedAt: e.pushedAt,
    isArchived: e.archived,
    isFork: e.fork,
    isDisabled: e.disabled,
    license: e.license,
    ci: e.ci,
    securityPolicy: e.securityPolicy,
    dependencyBot: e.depBot,
    latestReleaseAt: e.latestRelease?.publishedAt ?? null,
    hasRelease: !!e.latestRelease,
    scorecard: sc?.score ?? null,
    scorecardVulns: sc?.vulns ?? null,
    // Solo cuenta si hubo SBOM con versiones exactas (sin datos ≠ sin vulnerabilidades).
    criticalVulns: osv?.sbom && osv.deps > 0 ? osv.critical : null,
    criticalUnfixedVulns: osv?.sbom && osv.deps > 0 ? (osv.criticalUnfixed ?? 0) : null,
    highVulns: osv?.sbom && osv.deps > 0 ? osv.high : null,
  }
}

/** Construye la entrada YAML a partir de los datos enriquecidos (+ verify previo y top). */
export function buildEntry(opts: {
  e: EnrichedRepo
  sources: SourceName[]
  tags?: string[]
  sc?: ScorecardEntry
  osv?: OsvRepoEntry | null
  prev?: AppEntry | null
  top?: TopEntry
  now?: Date
}): AppEntry {
  const { e, sc, prev, top } = opts
  const [owner, repo] = e.full.split('/') as [string, string]
  const sources = [...new Set<SourceName>([...opts.sources, ...(top ? (['top'] as const) : [])])]
  const sig = {
    name: repo,
    description: e.description,
    topics: e.topics,
    languages: e.languages,
    primaryLanguage: e.primaryLanguage,
    deps: e.deps,
    rootFiles: e.rootFiles,
    isTemplate: e.template,
    sources,
    tags: opts.tags,
  }
  const stack = detectStack(sig)
  let platforms = detectPlatforms(sig, stack)
  if (top?.platforms?.length) platforms = top.platforms
  const osvOk = opts.osv?.sbom && opts.osv.deps > 0 ? opts.osv : null
  const { score, breakdown } = computeScore(scoreInputOf(e, sc, opts.osv), opts.now)
  // Verify vigente: mismo SHA que el fijado en top.yml (si es top) o el registrado.
  const verify = prev?.verify && (!top?.sha || prev.verify.sha === top.sha) ? prev.verify : null
  const verifiedBuildOk = verify?.tier === 'T2'
  const tier = computeTier({ score, verifiedBuildOk, reviewed: !!top?.reviewed })
  return {
    id: repoId(e.full),
    name: repo,
    owner,
    repo: e.full,
    url: e.url,
    homepage: e.homepage,
    description: e.description,
    kind: detectKind(sig),
    platforms,
    categories: detectCategories(sig),
    stack,
    license: e.license,
    sources,
    metrics: {
      stars: e.stars,
      forks: e.forks,
      openIssues: e.openIssues,
      pushedAt: e.pushedAt,
      createdAt: e.createdAt,
      primaryLanguage: e.primaryLanguage,
      languages: e.languages,
      latestRelease: e.latestRelease,
      defaultBranch: e.defaultBranch,
      headSha: e.headSha,
      isTemplate: e.template,
      topics: e.topics,
    },
    security: {
      securityPolicy: e.securityPolicy,
      dependencyBot: e.depBot,
      scorecard: sc?.score ?? null,
      scorecardDate: sc?.date ?? null,
      scorecardVulns: sc?.vulns ?? null,
      osv: osvOk ? { critical: osvOk.critical, criticalUnfixed: osvOk.criticalUnfixed ?? 0, high: osvOk.high, total: osvOk.total, deps: osvOk.deps, date: osvOk.fetchedAt.slice(0, 10) } : null,
    },
    ci: { state: e.ci },
    verify,
    score,
    scoreBreakdown: breakdown,
    tier,
    top: !!top,
    updatedAt: e.fetchedAt,
  }
}
