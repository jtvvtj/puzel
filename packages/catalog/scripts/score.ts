/**
 * SCORE + TIER — aplica exclusiones duras, calcula score/tier y escribe data/apps/<owner>__<repo>.yml.
 * Conserva resultados de `verify` existentes. Borra YAML de repos que ya no califican.
 *   pnpm --filter @puzel/catalog score
 */
import { readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { DiscoveredFile, EnrichedFile, ScorecardEntry } from '../src/cache-types'
import type { OsvCache } from '../src/osv'
import { buildEntry, readEntry, readTop, scoreInputOf, writeEntry } from '../src/entry'
import { repoId } from '../src/github'
import { DATA_DIR, P, log, readJson, writeJson } from '../src/paths'
import type { AppEntry, SourceName } from '../src/schema'
import { exclusionReason } from '../src/score'

function main() {
  const disc = readJson<DiscoveredFile | null>(P.discovered, null)
  const enr = readJson<EnrichedFile | null>(P.enriched, null)
  if (!disc || !enr) throw new Error('Faltan .cache/discovered.json o .cache/enriched.json (corre discover + enrich).')
  const sc = readJson<Record<string, ScorecardEntry>>(P.scorecard, {})
  const osv = readJson<OsvCache>(P.osv, { repos: {}, vulns: {} }).repos
  const top = readTop()
  const topById = new Map(top.apps.map((t) => [t.id, t]))

  // Fusionar fuentes por clave canónica (renombrados → mismo repo).
  const merged = new Map<string, { sources: Set<SourceName>; tags: Set<string> }>()
  for (const d of Object.values(disc.repos)) {
    const k = d.repo.toLowerCase()
    const canon = enr.aliases[k] ?? k
    if (!enr.repos[canon]) continue
    let m = merged.get(canon)
    if (!m) merged.set(canon, (m = { sources: new Set(), tags: new Set() }))
    for (const s of d.sources) m.sources.add(s)
    for (const t of d.tags ?? []) m.tags.add(t)
  }

  const excluded: Record<string, number> = {}
  const keep = new Set<string>()
  const now = new Date()
  let written = 0
  let yaml = 0
  const scored: AppEntry[] = []
  for (const [canon, m] of merged) {
    const e = enr.repos[canon]!
    const id = repoId(e.full)
    const t = topById.get(id)
    const reason = exclusionReason(scoreInputOf(e, sc[canon], osv[canon]), now)
    // El top curado se indexa siempre que no esté archivado/sin licencia (se marca igual).
    if (reason && !(t && reason !== 'archived' && reason !== 'no-license')) {
      excluded[reason] = (excluded[reason] ?? 0) + 1
      continue
    }
    if (e.mirror) {
      excluded.mirror = (excluded.mirror ?? 0) + 1
      continue
    }
    const prev = readEntry(id)
    const entry = buildEntry({ e, sources: [...m.sources], tags: [...m.tags], sc: sc[canon], osv: osv[canon], prev, top: t, now })
    scored.push(entry)
    // YAML versionado solo para lo que vale la pena revisar: T1+, top curado o verificado.
    if (entry.tier !== 'T0' || entry.top || entry.verify) {
      writeEntry(entry)
      keep.add(`${id}.yml`)
      yaml++
    }
    written++
  }

  // Limpiar YAML obsoletos (solo archivos de entradas, nunca top.yml/index).
  let removed = 0
  for (const f of readdirSync(DATA_DIR)) {
    if (!f.endsWith('.yml') || !f.includes('__') || keep.has(f)) continue
    rmSync(join(DATA_DIR, f))
    removed++
  }
  writeJson(P.scored, scored)
  const partial = { yaml, discovered: Object.keys(disc.repos).length, enriched: Object.keys(enr.repos).length, notFound: enr.notFound.length, excluded, indexed: written }
  writeJson(P.stats, partial, true)
  log(`✔ score: ${written} entradas (${yaml} YAML T1+/top), ${removed} obsoletas borradas`)
  log('  excluidos:', JSON.stringify(excluded))
}

main()
