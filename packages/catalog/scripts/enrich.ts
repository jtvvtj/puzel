/**
 * ENRICH — metadatos vía GitHub GraphQL por lotes (alias) + OpenSSF Scorecard para candidatos T1.
 *   pnpm --filter @tgh/catalog enrich [--limit N] [--batch 40] [--stale-hours 0] [--no-scorecard]
 */
import pLimit from 'p-limit'
import type { DiscoveredFile, EnrichedFile, EnrichedRepo, ScorecardEntry } from '../src/cache-types'
import { ghGraphql, githubToken, sleep } from '../src/github'
import { P, log, parseArgs, readJson, writeJson } from '../src/paths'
import { computeScore, exclusionReason, T1_MIN_SCORE } from '../src/score'
import { depsFromPackageJson } from '../src/stack'

const FRAGMENT = `fragment R on Repository {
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

interface RawRepo {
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
  db1: unknown
  db2: unknown
  rn1: unknown
  rn2: unknown
  rn3: unknown
  rn4: unknown
  rn5: unknown
}

function ciState(s: string | undefined | null): EnrichedRepo['ci'] {
  if (!s) return 'none'
  if (s === 'SUCCESS') return 'success'
  if (s === 'PENDING' || s === 'EXPECTED') return 'pending'
  return 'failure'
}

export function normalize(r: RawRepo): EnrichedRepo {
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
    deps,
    depBot: r.db1 || r.db2 ? 'dependabot' : r.rn1 || r.rn2 || r.rn3 || r.rn4 || r.rn5 ? 'renovate' : 'none',
    fetchedAt: new Date().toISOString(),
  }
}

const gqlStr = (s: string) => JSON.stringify(s)

async function fetchBatch(keys: string[]): Promise<{ found: Map<string, RawRepo>; missing: string[] }> {
  const parts = keys.map((k, i) => {
    const [owner, name] = k.split('/') as [string, string]
    return `r${i}: repository(owner: ${gqlStr(owner)}, name: ${gqlStr(name)}) { ...R }`
  })
  const q = `query { rateLimit { cost remaining resetAt } ${parts.join('\n')} }\n${FRAGMENT}`
  const res = await ghGraphql<Record<string, RawRepo | null> & { rateLimit: { cost: number; remaining: number; resetAt: string } }>(q, {}, { log })
  const found = new Map<string, RawRepo>()
  const missing: string[] = []
  if (!res.data) {
    // Lote fallido completo (p. ej. timeout persistente): partir en dos.
    if (keys.length > 1) {
      const mid = Math.ceil(keys.length / 2)
      const a = await fetchBatch(keys.slice(0, mid))
      const b = await fetchBatch(keys.slice(mid))
      return { found: new Map([...a.found, ...b.found]), missing: [...a.missing, ...b.missing] }
    }
    return { found, missing: keys }
  }
  keys.forEach((k, i) => {
    const r = res.data![`r${i}`]
    if (r && r.nameWithOwner) found.set(k, r)
    else missing.push(k)
  })
  const rl = res.data.rateLimit
  if (rl && rl.remaining < 300) {
    const w = new Date(rl.resetAt).getTime() - Date.now() + 3000
    log(`  ⏸ rate limit GraphQL: quedan ${rl.remaining}; esperando ${Math.round(w / 1000)}s`)
    await sleep(Math.max(1000, w))
  }
  return { found, missing }
}

// ───────────────────────── Scorecard ─────────────────────────
interface ScorecardApi {
  score?: number
  date?: string
  checks?: { name: string; score: number }[]
}

async function fetchScorecard(full: string): Promise<ScorecardEntry> {
  const url = `https://api.securityscorecards.dev/projects/github.com/${full}`
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'tgh-catalog/0.1' } })
      if (res.status === 404) return { score: null, date: null, vulns: null, fetchedAt: new Date().toISOString() }
      if (res.ok) {
        const j = (await res.json()) as ScorecardApi
        const v = j.checks?.find((c) => c.name === 'Vulnerabilities')
        return { score: typeof j.score === 'number' ? j.score : null, date: j.date ?? null, vulns: v && v.score >= 0 ? v.score : null, fetchedAt: new Date().toISOString() }
      }
    } catch {
      /* reintento */
    }
    await sleep(1000 * 2 ** attempt)
  }
  return { score: null, date: null, vulns: null, fetchedAt: new Date().toISOString() }
}

async function main() {
  const { flags } = parseArgs()
  if (!githubToken()) throw new Error('Falta token de GitHub.')
  const disc = readJson<DiscoveredFile | null>(P.discovered, null)
  if (!disc) throw new Error('No hay .cache/discovered.json: corre `discover` primero.')
  const limit = flags.limit ? Number(flags.limit) : Infinity
  const batchSize = Number(flags.batch ?? 40)
  const staleHours = Number(flags['stale-hours'] ?? 0)
  const prev = readJson<EnrichedFile>(P.enriched, { generatedAt: '', repos: {}, notFound: [], aliases: {} })

  const keys = Object.values(disc.repos).map((r) => r.repo).slice(0, limit)
  const fresh = (k: string) => {
    const canon = prev.aliases[k.toLowerCase()] ?? k.toLowerCase()
    const e = prev.repos[canon]
    return staleHours > 0 && e && Date.now() - new Date(e.fetchedAt).getTime() < staleHours * 3_600_000
  }
  const todo = keys.filter((k) => !fresh(k))
  log(`▶ enrich: ${keys.length} candidatos, ${todo.length} a consultar (lotes de ${batchSize})`)

  const out: EnrichedFile = { generatedAt: new Date().toISOString(), repos: {}, notFound: [], aliases: {} }
  // Conservar los frescos.
  for (const k of keys) if (fresh(k)) {
    const canon = prev.aliases[k.toLowerCase()] ?? k.toLowerCase()
    out.repos[canon] = prev.repos[canon]!
    if (canon !== k.toLowerCase()) out.aliases[k.toLowerCase()] = canon
  }

  const batches: string[][] = []
  for (let i = 0; i < todo.length; i += batchSize) batches.push(todo.slice(i, i + batchSize))
  const lim = pLimit(Number(flags.concurrency ?? 2))
  let done = 0
  const t0 = Date.now()
  await Promise.all(
    batches.map((b) =>
      lim(async () => {
        const { found, missing } = await fetchBatch(b)
        for (const [k, raw] of found) {
          const e = normalize(raw)
          const canon = e.full.toLowerCase()
          out.repos[canon] = e
          if (canon !== k.toLowerCase()) out.aliases[k.toLowerCase()] = canon
        }
        out.notFound.push(...missing.map((m) => m.toLowerCase()))
        done += b.length
        if ((done / batchSize) % 10 < 1 || done === todo.length) log(`  … ${done}/${todo.length} (${Math.round((Date.now() - t0) / 1000)}s)`)
        // Checkpoint periódico.
        if ((done / batchSize) % 25 < 1) writeJson(P.enriched, out)
      }),
    ),
  )
  writeJson(P.enriched, out)
  log(`✔ GraphQL: ${Object.keys(out.repos).length} repos, ${out.notFound.length} no encontrados, ${Object.keys(out.aliases).length} renombrados`)

  // Scorecard solo para candidatos T1 (score sin Scorecard ≥ umbral − 10).
  if (flags['no-scorecard']) return
  const sc = readJson<Record<string, ScorecardEntry>>(P.scorecard, {})
  const cands = Object.values(out.repos).filter((e) => {
    const input = { stars: e.stars, forks: e.forks, pushedAt: e.pushedAt, isArchived: e.archived, isFork: e.fork, isDisabled: e.disabled, license: e.license, ci: e.ci, securityPolicy: e.securityPolicy, dependencyBot: e.depBot, latestReleaseAt: e.latestRelease?.publishedAt ?? null, hasRelease: !!e.latestRelease, scorecard: null, scorecardVulns: null }
    return !exclusionReason(input) && computeScore(input).score >= T1_MIN_SCORE - 10
  })
  const week = 7 * 86_400_000
  const need = cands.filter((e) => {
    const c = sc[e.full.toLowerCase()]
    return !c || Date.now() - new Date(c.fetchedAt).getTime() > week
  })
  log(`▶ Scorecard: ${cands.length} candidatos T1, ${need.length} a consultar`)
  const slim = pLimit(Number(flags['scorecard-concurrency'] ?? 8))
  let n = 0
  let withData = 0
  await Promise.all(
    need.map((e) =>
      slim(async () => {
        const r = await fetchScorecard(e.full)
        sc[e.full.toLowerCase()] = r
        if (r.score != null) withData++
        if (++n % 200 === 0) {
          log(`  … scorecard ${n}/${need.length}`)
          writeJson(P.scorecard, sc)
        }
      }),
    ),
  )
  writeJson(P.scorecard, sc)
  log(`✔ Scorecard: ${withData}/${need.length} con datos (resto 404 = sin datos)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
