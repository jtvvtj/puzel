/**
 * Lógica de ENRICH (separada del script para poder testearla con mocks):
 * consulta GraphQL por lotes con alias, normalización y OpenSSF Scorecard.
 */
import type { EnrichedRepo, ScorecardEntry } from './cache-types'
import { ghGraphql, sleep, type GqlResult } from './github'
import { computeScore, exclusionReason, T1_MIN_SCORE } from './score'
import { depsFromPackageJson } from './stack'

export const FRAGMENT = `fragment R on Repository {
  nameWithOwner url description homepageUrl stargazerCount forkCount pushedAt createdAt
  isArchived isTemplate isFork isDisabled isMirror isSecurityPolicyEnabled
  licenseInfo { spdxId }
  repositoryTopics(first: 20) { nodes { topic { name } } }
  primaryLanguage { name }
  languages(first: 6, orderBy: {field: SIZE, direction: DESC}) { nodes { name } }
  latestRelease { tagName publishedAt }
  issues(states: OPEN) { totalCount }
  defaultBranchRef { name target { ... on Commit { oid statusCheckRollup { state } } } }
  root: object(expression: "HEAD:") { ... on Tree { entries { name } } }
  pkg: object(expression: "HEAD:package.json") { ... on Blob { text } }
  pkgWeb: object(expression: "HEAD:apps/web/package.json") { ... on Blob { text } }
  db1: object(expression: "HEAD:.github/dependabot.yml") { id }
  db2: object(expression: "HEAD:.github/dependabot.yaml") { id }
  rn1: object(expression: "HEAD:renovate.json") { id }
  rn2: object(expression: "HEAD:.github/renovate.json") { id }
  rn3: object(expression: "HEAD:renovate.json5") { id }
  rn4: object(expression: "HEAD:.renovaterc.json") { id }
  rn5: object(expression: "HEAD:.github/renovate.json5") { id }
}`

export interface RawRepo {
  nameWithOwner: string
  url: string
  description: string | null
  homepageUrl: string | null
  stargazerCount: number
  forkCount: number
  pushedAt: string | null
  createdAt: string | null
  isArchived: boolean
  isTemplate: boolean
  isFork: boolean
  isDisabled: boolean
  isMirror: boolean
  isSecurityPolicyEnabled: boolean | null
  licenseInfo: { spdxId: string | null } | null
  repositoryTopics: { nodes: { topic: { name: string } }[] }
  primaryLanguage: { name: string } | null
  languages: { nodes: { name: string }[] } | null
  latestRelease: { tagName: string; publishedAt: string | null } | null
  issues: { totalCount: number }
  defaultBranchRef: { name: string; target: { oid?: string; statusCheckRollup?: { state: string } | null } | null } | null
  root: { entries?: { name: string }[] } | null
  pkg: { text?: string | null } | null
  pkgWeb: { text?: string | null } | null
  db1?: unknown
  db2?: unknown
  rn1?: unknown
  rn2?: unknown
  rn3?: unknown
  rn4?: unknown
  rn5?: unknown
}

export function ciState(s: string | undefined | null): EnrichedRepo['ci'] {
  if (!s) return 'none'
  if (s === 'SUCCESS') return 'success'
  if (s === 'PENDING' || s === 'EXPECTED') return 'pending'
  return 'failure'
}

/** "NOASSERTION" = GitHub detectó un archivo de licencia pero no lo reconoce → se guarda tal cual (cuenta como "otra"). */
export function normalize(r: RawRepo, now: Date = new Date()): EnrichedRepo {
  const spdx = r.licenseInfo?.spdxId ?? null
  const deps1 = depsFromPackageJson(r.pkg?.text)
  const deps2 = depsFromPackageJson(r.pkgWeb?.text)
  const deps = deps1 || deps2 ? [...new Set([...(deps1 ?? []), ...(deps2 ?? [])])] : null
  return {
    full: r.nameWithOwner,
    url: r.url,
    description: r.description?.trim() || null,
    homepage: r.homepageUrl?.trim() || null,
    stars: r.stargazerCount,
    forks: r.forkCount,
    pushedAt: r.pushedAt ?? r.createdAt ?? new Date(0).toISOString(),
    createdAt: r.createdAt,
    archived: r.isArchived,
    template: r.isTemplate,
    fork: r.isFork,
    disabled: r.isDisabled,
    mirror: r.isMirror,
    securityPolicy: !!r.isSecurityPolicyEnabled,
    license: spdx,
    topics: r.repositoryTopics.nodes.map((n) => n.topic.name),
    primaryLanguage: r.primaryLanguage?.name ?? null,
    languages: r.languages?.nodes.map((n) => n.name) ?? [],
    latestRelease: r.latestRelease ? { tag: r.latestRelease.tagName, publishedAt: r.latestRelease.publishedAt } : null,
    openIssues: r.issues.totalCount,
    defaultBranch: r.defaultBranchRef?.name ?? null,
    headSha: r.defaultBranchRef?.target?.oid ?? null,
    ci: ciState(r.defaultBranchRef?.target?.statusCheckRollup?.state),
    rootFiles: r.root?.entries?.map((e) => e.name) ?? null,
    // Solo nos quedamos con los nombres de dependencias (no versiones): basta para detectar el stack.
    deps,
    depBot: r.db1 || r.db2 ? 'dependabot' : r.rn1 || r.rn2 || r.rn3 || r.rn4 || r.rn5 ? 'renovate' : 'none',
    fetchedAt: now.toISOString(),
  }
}

const gqlStr = (s: string) => JSON.stringify(s)

type RateLimit = { cost: number; remaining: number; resetAt: string }
export type GqlFn = <T>(query: string) => Promise<GqlResult<T>>

export function batchQuery(keys: string[]): string {
  const parts = keys.map((k, i) => {
    const [owner, name] = k.split('/') as [string, string]
    return `r${i}: repository(owner: ${gqlStr(owner)}, name: ${gqlStr(name)}) { ...R }`
  })
  return `query { rateLimit { cost remaining resetAt } ${parts.join('\n')} }\n${FRAGMENT}`
}

const defaultGql: GqlFn = (q) => ghGraphql(q, {}, { serverRetries: 2, log: (m) => console.log(m) })

/**
 * Pide un lote de repos con alias. Si el lote falla entero (502/timeout de GitHub con consultas
 * pesadas), lo parte en dos recursivamente; un repo suelto que sigue fallando se marca como faltante.
 */
export async function fetchBatch(
  keys: string[],
  opts: { gql?: GqlFn; onRateLimit?: (rl: RateLimit) => Promise<void> } = {},
): Promise<{ found: Map<string, RawRepo>; missing: string[]; failed: string[] }> {
  const gql = opts.gql ?? defaultGql
  let res: GqlResult<Record<string, RawRepo | null> & { rateLimit?: RateLimit }> | null = null
  try {
    res = await gql<Record<string, RawRepo | null> & { rateLimit?: RateLimit }>(batchQuery(keys))
  } catch {
    res = null
  }
  const found = new Map<string, RawRepo>()
  const missing: string[] = []
  if (!res?.data) {
    if (keys.length > 1) {
      const mid = Math.ceil(keys.length / 2)
      const a = await fetchBatch(keys.slice(0, mid), opts)
      const b = await fetchBatch(keys.slice(mid), opts)
      return { found: new Map([...a.found, ...b.found]), missing: [...a.missing, ...b.missing], failed: [...a.failed, ...b.failed] }
    }
    // Falla persistente de un solo repo: no es "no existe", es error transitorio → se reintenta en la próxima corrida.
    return { found, missing, failed: keys }
  }
  const data = res.data
  keys.forEach((k, i) => {
    const r = data[`r${i}`]
    if (r && r.nameWithOwner) found.set(k, r)
    else missing.push(k)
  })
  if (data.rateLimit && opts.onRateLimit) await opts.onRateLimit(data.rateLimit)
  return { found, missing, failed: [] }
}

/** Espera hasta el reset si quedan pocos puntos de GraphQL. */
export async function waitRateLimit(rl: RateLimit, log: (m: string) => void, floor = 300): Promise<void> {
  if (rl.remaining >= floor) return
  const w = new Date(rl.resetAt).getTime() - Date.now() + 3000
  log(`  ⏸ rate limit GraphQL: quedan ${rl.remaining}; esperando ${Math.round(w / 1000)}s`)
  await sleep(Math.max(1000, w))
}

// ───────────────────────── Scorecard ─────────────────────────
interface ScorecardApi {
  score?: number
  date?: string
  checks?: { name: string; score: number }[]
}

export function parseScorecard(j: ScorecardApi, now: Date = new Date()): ScorecardEntry {
  const v = j.checks?.find((c) => c.name === 'Vulnerabilities')
  return {
    score: typeof j.score === 'number' && j.score >= 0 ? j.score : null,
    date: j.date ?? null,
    vulns: v && v.score >= 0 ? v.score : null,
    fetchedAt: now.toISOString(),
  }
}

export async function fetchScorecard(full: string, fetchFn: typeof fetch = fetch): Promise<ScorecardEntry> {
  const url = `https://api.securityscorecards.dev/projects/github.com/${full}`
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetchFn(url, { headers: { Accept: 'application/json', 'User-Agent': 'puzel-catalog/0.1' } })
      if (res.status === 404) return { score: null, date: null, vulns: null, fetchedAt: new Date().toISOString() }
      if (res.ok) return parseScorecard((await res.json()) as ScorecardApi)
    } catch {
      /* reintento */
    }
    await sleep(1000 * 2 ** attempt)
  }
  return { score: null, date: null, vulns: null, fetchedAt: new Date().toISOString() }
}

/**
 * Candidatos a T1 para consultar Scorecard: sin exclusión dura y con score (sin Scorecard) ≥ umbral − 10
 * (Scorecard puede sumar hasta +10 sobre el neutro de 5 puntos).
 */
export function isScorecardCandidate(e: EnrichedRepo, now: Date = new Date()): boolean {
  const input = {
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
    scorecard: null,
    scorecardVulns: null,
  }
  return !exclusionReason(input, now) && computeScore(input, now).score >= T1_MIN_SCORE - 10
}
