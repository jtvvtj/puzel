/**
 * ENRICH — metadatos vía GitHub GraphQL por lotes (alias) + OpenSSF Scorecard para candidatos T1.
 *   pnpm --filter @puzel/catalog enrich [--limit N] [--batch 20] [--concurrency 2] [--stale-hours 0] [--no-scorecard]
 * --stale-hours H: reutiliza lo consultado hace menos de H horas (corridas incrementales).
 * Luego: OpenSSF Scorecard y OSV (SBOM → querybatch) para candidatos T1 (--no-scorecard / --no-osv).
 */
import pLimit from 'p-limit'
import type { DiscoveredFile, EnrichedFile, ScorecardEntry } from '../src/cache-types'
import { fetchBatch, fetchScorecard, isScorecardCandidate, normalize, waitRateLimit } from '../src/enrich'
import { ghRest, githubToken } from '../src/github'
import { type OsvCache, osvQueryBatch, purlsFromSbom, resolveSeverities, summarize } from '../src/osv'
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

  if (!flags['no-scorecard']) await scorecardStep(out, flags)
  if (!flags['no-osv']) await osvStep(out, flags)
  enforceCacheBudget(log)
}

async function scorecardStep(out: EnrichedFile, flags: Record<string, string | true>) {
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
}

/**
 * OSV: para candidatos T1, SBOM de GitHub (REST, 1 llamada por repo) → purls exactos → OSV querybatch
 * → severidad por id (caché compartida). Resultados en .cache/osv.json (compacto: conteos, no listas).
 *   --no-osv · --osv-limit N · --osv-concurrency 4 · (refresca entradas de más de 7 días)
 */
async function osvStep(out: EnrichedFile, flags: Record<string, string | true>) {
  const cache = readJson<OsvCache>(P.osv, { repos: {}, vulns: {} })
  const week = 7 * 86_400_000
  const need = Object.values(out.repos)
    .filter((e) => isScorecardCandidate(e))
    .filter((e) => {
      const c = cache.repos[e.full.toLowerCase()]
      return !c || Date.now() - new Date(c.fetchedAt).getTime() > week
    })
    .slice(0, flags['osv-limit'] ? Number(flags['osv-limit']) : Infinity)
  log(`▶ OSV: ${need.length} repos a consultar (SBOM de GitHub → OSV querybatch)`)
  const lim = pLimit(Number(flags['osv-concurrency'] ?? 4))
  let n = 0
  let withSbom = 0
  let flagged = 0
  let unfixed = 0
  let sbomErrors = 0
  await Promise.all(
    need.map((e) =>
      lim(async () => {
        const key = e.full.toLowerCase()
        let purls: string[] = []
        let sbom = false
        try {
          // null = 404 (grafo de dependencias desactivado): se guarda como "sin SBOM" por una semana.
          const r = await ghRest<Parameters<typeof purlsFromSbom>[0]>(`/repos/${e.full}/dependency-graph/sbom`, { retries: 3 })
          if (r) {
            purls = purlsFromSbom(r.data)
            sbom = true
          }
        } catch {
          // Rate limit secundario / timeout en monorepos enormes: no se guarda nada → se reintenta en la próxima corrida.
          sbomErrors++
          return
        }
        try {
          const hits = purls.length ? await osvQueryBatch(purls) : new Map<string, string[]>()
          const ids = [...hits.values()].flat()
          if (ids.length) await resolveSeverities(ids, cache.vulns)
          const s = summarize(purls, hits, cache.vulns, sbom)
          cache.repos[key] = s
          if (sbom) withSbom++
          if (s.critical > 0) flagged++
          if (s.criticalUnfixed > 0) unfixed++
        } catch {
          /* OSV caído: se reintenta en la próxima corrida */
        }
        if (++n % 100 === 0) {
          log(`  … osv ${n}/${need.length} (${withSbom} con SBOM, ${flagged} con críticas, ${unfixed} con críticas sin parche)`)
          writeJson(P.osv, cache)
        }
      }),
    ),
  )
  for (const k of Object.keys(cache.repos)) if (!out.repos[k]) delete cache.repos[k]
  writeJson(P.osv, cache)
  log(`✔ OSV: ${n} consultados (${sbomErrors} SBOM con error transitorio, se reintentan), ${withSbom} con SBOM, ${flagged} con vulnerabilidades críticas (${unfixed} sin parche publicado → excluidos) · ${Object.keys(cache.vulns).length} ids en caché`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
