/**
 * ENRICH — metadatos vía GitHub GraphQL por lotes (alias) + OpenSSF Scorecard para candidatos T1.
 *   pnpm --filter @tgh/catalog enrich [--limit N] [--batch 20] [--concurrency 2] [--stale-hours 0] [--no-scorecard]
 * --stale-hours H: reutiliza lo consultado hace menos de H horas (corridas incrementales).
 */
import pLimit from 'p-limit'
import type { DiscoveredFile, EnrichedFile, ScorecardEntry } from '../src/cache-types'
import { fetchBatch, fetchScorecard, isScorecardCandidate, normalize, waitRateLimit } from '../src/enrich'
import { githubToken } from '../src/github'
import { P, enforceCacheBudget, log, parseArgs, readJson, writeJson } from '../src/paths'

async function main() {
  const { flags } = parseArgs()
  if (!githubToken()) throw new Error('Falta token de GitHub (CATALOG_TOKEN/GITHUB_TOKEN o `gh auth login`).')
  const disc = readJson<DiscoveredFile | null>(P.discovered, null)
  if (!disc) throw new Error('No hay .cache/discovered.json: corre `discover` primero.')
  const limit = flags.limit ? Number(flags.limit) : Infinity
  const batchSize = Number(flags.batch ?? 20)
  const staleHours = Number(flags['stale-hours'] ?? 0)
  const prev = readJson<EnrichedFile>(P.enriched, { generatedAt: '', repos: {}, notFound: [], aliases: {} })

  const keys = Object.values(disc.repos).map((r) => r.repo).slice(0, limit)
  const canonOf = (k: string) => prev.aliases[k.toLowerCase()] ?? k.toLowerCase()
  const fresh = (k: string) => {
    const e = prev.repos[canonOf(k)]
    return staleHours > 0 && !!e && Date.now() - new Date(e.fetchedAt).getTime() < staleHours * 3_600_000
  }
  const todo = keys.filter((k) => !fresh(k))
  log(`▶ enrich: ${keys.length} candidatos, ${todo.length} a consultar (lotes de ${batchSize})`)

  const out: EnrichedFile = { generatedAt: new Date().toISOString(), repos: {}, notFound: [], aliases: {} }
  const keepPrev = (k: string) => {
    const canon = canonOf(k)
    const e = prev.repos[canon]
    if (!e) return false
    out.repos[canon] = e
    if (canon !== k.toLowerCase()) out.aliases[k.toLowerCase()] = canon
    return true
  }
  for (const k of keys) if (fresh(k)) keepPrev(k)

  const batches: string[][] = []
  for (let i = 0; i < todo.length; i += batchSize) batches.push(todo.slice(i, i + batchSize))
  const lim = pLimit(Number(flags.concurrency ?? 2))
  let done = 0
  let batchesDone = 0
  let failedTotal = 0
  const t0 = Date.now()
  await Promise.all(
    batches.map((b) =>
      lim(async () => {
        const { found, missing, failed } = await fetchBatch(b, { onRateLimit: (rl) => waitRateLimit(rl, log) })
        for (const [k, raw] of found) {
          const e = normalize(raw)
          const canon = e.full.toLowerCase()
          out.repos[canon] = e
          if (canon !== k.toLowerCase()) out.aliases[k.toLowerCase()] = canon
        }
        out.notFound.push(...missing.map((m) => m.toLowerCase()))
        // Error transitorio: conservar el dato anterior si existe (no se pierde el repo del índice).
        for (const f of failed) if (!keepPrev(f)) failedTotal++
        done += b.length
        batchesDone++
        if (batchesDone % 20 === 0 || done === todo.length) log(`  … ${done}/${todo.length} (${Math.round((Date.now() - t0) / 1000)}s)`)
        if (batchesDone % 50 === 0) writeJson(P.enriched, out) // checkpoint
      }),
    ),
  )
  writeJson(P.enriched, out)
  log(
    `✔ GraphQL: ${Object.keys(out.repos).length} repos, ${out.notFound.length} no encontrados, ${Object.keys(out.aliases).length} renombrados, ${failedTotal} con error transitorio`,
  )

  if (flags['no-scorecard']) return enforceCacheBudget(log)
  const sc = readJson<Record<string, ScorecardEntry>>(P.scorecard, {})
  const cands = Object.values(out.repos).filter((e) => isScorecardCandidate(e))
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
  // Podar entradas de repos que ya no están en el universo enriquecido.
  for (const k of Object.keys(sc)) if (!out.repos[k]) delete sc[k]
  writeJson(P.scorecard, sc)
  log(`✔ Scorecard: ${withData}/${need.length} con datos (resto 404 = proyecto no evaluado por OpenSSF)`)
  enforceCacheBudget(log)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
