/**
 * BUILD — lee data/apps/*.yml (validando el schema) y genera:
 *   data/apps/index.json   (compacto, lo consume la UI /apps)
 *   data/apps/index.sqlite (tabla `repos` para consultas ad-hoc)
 *   data/apps/stats.json   (conteos)
 *   pnpm --filter @tgh/catalog build [--check]
 */
import { existsSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { parse as parseYaml } from 'yaml'
import { DATA_DIR, P, log, parseArgs, readJson, writeJson } from '../src/paths'
import { AppEntry, type CatalogStats, type IndexFile, type IndexRow, SCORE_KEYS, TIERS, type Tier } from '../src/schema'

function toRow(e: AppEntry): IndexRow {
  const desc = e.description ?? ''
  return {
    id: e.id,
    r: e.repo,
    d: desc.length > 240 ? `${desc.slice(0, 237)}…` : desc,
    h: e.homepage,
    k: e.kind,
    p: e.platforms,
    c: e.categories,
    s: e.stack,
    l: e.license,
    st: e.metrics.stars,
    fo: e.metrics.forks,
    is: e.metrics.openIssues,
    pu: e.metrics.pushedAt.slice(0, 10),
    cr: e.metrics.createdAt?.slice(0, 10) ?? null,
    lang: e.metrics.primaryLanguage,
    rel: e.metrics.latestRelease?.tag ?? null,
    sc: e.score,
    t: e.tier,
    top: e.top ? 1 : 0,
    ci: e.ci.state,
    sec: { pol: e.security.securityPolicy ? 1 : 0, bot: e.security.dependencyBot, ssf: e.security.scorecard, ...(e.security.osv ? { osv: [e.security.osv.critical, e.security.osv.high] as [number, number] } : {}) },
    v: e.verify
      ? {
          ok: e.verify.tier === 'T2',
          at: e.verify.at.slice(0, 10),
          pm: e.verify.packageManager,
          sha: e.verify.sha.slice(0, 10),
          ...(e.verify.observations?.length ? { ob: groupObservations(e.verify.observations) } : {}),
        }
      : null,
    sha: e.metrics.headSha?.slice(0, 10) ?? null,
    src: e.sources,
    sb: SCORE_KEYS.map((k) => e.scoreBreakdown[k] ?? 0),
  }
}

function writeSqlite(entries: AppEntry[]) {
  const tmp = `${P.sqlite}.${process.pid}.tmp`
  rmSync(tmp, { force: true })
  const db = new DatabaseSync(tmp)
  db.exec(`
    CREATE TABLE repos (
      id TEXT PRIMARY KEY, repo TEXT NOT NULL, name TEXT, owner TEXT, url TEXT, homepage TEXT, description TEXT,
      kind TEXT, platforms TEXT, categories TEXT, stack TEXT, license TEXT, sources TEXT,
      stars INTEGER, forks INTEGER, open_issues INTEGER, pushed_at TEXT, created_at TEXT, primary_language TEXT,
      latest_release TEXT, head_sha TEXT, is_template INTEGER, topics TEXT,
      security_policy INTEGER, dependency_bot TEXT, scorecard REAL, scorecard_vulns REAL, ci_state TEXT,
      verify_ok INTEGER, verify_at TEXT, score INTEGER, tier TEXT, top INTEGER, updated_at TEXT, json TEXT
    );
    CREATE INDEX repos_score ON repos(score DESC);
    CREATE INDEX repos_tier ON repos(tier);
    CREATE INDEX repos_kind ON repos(kind);
  `)
  const ins = db.prepare(`INSERT INTO repos VALUES (${Array(35).fill('?').join(',')})`)
  db.exec('BEGIN')
  for (const e of entries) {
    ins.run(
      e.id, e.repo, e.name, e.owner, e.url, e.homepage, e.description,
      e.kind, e.platforms.join(','), e.categories.join(','), e.stack.join(','), e.license, e.sources.join(','),
      e.metrics.stars, e.metrics.forks, e.metrics.openIssues, e.metrics.pushedAt, e.metrics.createdAt, e.metrics.primaryLanguage,
      e.metrics.latestRelease?.tag ?? null, e.metrics.headSha, e.metrics.isTemplate ? 1 : 0, e.metrics.topics.join(','),
      e.security.securityPolicy ? 1 : 0, e.security.dependencyBot, e.security.scorecard, e.security.scorecardVulns, e.ci.state,
      e.verify ? (e.verify.tier === 'T2' ? 1 : 0) : null, e.verify?.at ?? null, e.score, e.tier, e.top ? 1 : 0, e.updatedAt, JSON.stringify(e),
    )
  }
  db.exec('COMMIT')
  db.close()
  renameSync(tmp, P.sqlite)
}

function main() {
  const { flags } = parseArgs()
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith('.yml') && f.includes('__'))
  const entries: AppEntry[] = []
  const errors: string[] = []
  for (const f of files) {
    const parsed = AppEntry.safeParse(parseYaml(readFileSync(join(DATA_DIR, f), 'utf8')))
    if (!parsed.success) errors.push(`${f}: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`)
    else if (`${parsed.data.id}.yml` !== f) errors.push(`${f}: id «${parsed.data.id}» no coincide con el nombre de archivo`)
    else entries.push(parsed.data)
  }
  if (errors.length) {
    console.error(`✖ ${errors.length} YAML inválidos:\n  ${errors.slice(0, 30).join('\n  ')}`)
    process.exit(1)
  }
  log(`✔ ${entries.length} YAML válidos`)
  // Entradas T0 (sin YAML) desde la caché de `score`; el YAML manda si existe (verify, ediciones a mano).
  const withYaml = new Set(entries.map((e) => e.id))
  const cached = readJson<AppEntry[]>(P.scored, [])
  for (const e of cached) if (!withYaml.has(e.id)) entries.push(e)
  log(`  + ${entries.length - withYaml.size} entradas T0 desde .cache/scored.json`)
  if (flags.check) return

  entries.sort((a, b) => b.score - a.score || b.metrics.stars - a.metrics.stars)
  const prevStats = readJson<Partial<CatalogStats>>(P.stats, {})
  const tiers = Object.fromEntries(TIERS.map((t) => [t, 0])) as Record<Tier, number>
  const kinds: Record<string, number> = {}
  const bySource: Record<string, number> = {}
  for (const e of entries) {
    tiers[e.tier]++
    kinds[e.kind] = (kinds[e.kind] ?? 0) + 1
    for (const s of e.sources) bySource[s] = (bySource[s] ?? 0) + 1
  }
  const stats: CatalogStats = {
    discovered: prevStats.discovered ?? entries.length,
    enriched: prevStats.enriched ?? entries.length,
    notFound: prevStats.notFound ?? 0,
    excluded: prevStats.excluded ?? {},
    indexed: entries.length,
    yaml: withYaml.size,
    tiers,
    kinds,
    bySource,
  }
  const index: IndexFile = { v: 2, generatedAt: new Date().toISOString(), stats, rows: entries.map(toRow) }
  writeJson(P.index, index)
  writeJson(P.stats, stats, true)
  writeSqlite(entries)
  const kb = (p: string) => (existsSync(p) ? Math.round(readFileSync(p).length / 1024) : 0)
  log(`✔ index.json (${kb(P.index)} KB) · index.sqlite (${kb(P.sqlite)} KB)`)
  log(`  tiers: ${JSON.stringify(tiers)} · tipos: ${JSON.stringify(kinds)}`)
}

main()

/** Observaciones con la misma explicación se muestran una sola vez, con todas sus referencias. */
function groupObservations(obs: { kind: 'semgrep' | 'osv'; ref: string; detail: string }[]) {
  const groups = new Map<string, { k: 'semgrep' | 'osv'; refs: string[]; d: string }>()
  for (const o of obs) {
    const key = `${o.kind}\u0000${o.detail}`
    const g = groups.get(key) ?? { k: o.kind, refs: [], d: o.detail }
    g.refs.push(o.ref)
    groups.set(key, g)
  }
  return [...groups.values()].map((g) => ({ k: g.k, r: g.refs.length > 3 ? `${g.refs.slice(0, 3).join(' · ')} (+${g.refs.length - 3})` : g.refs.join(' · '), d: g.d }))
}
