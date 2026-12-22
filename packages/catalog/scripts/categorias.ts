/**
 * CATEGORÍAS — bases de todo tipo (plan, sección 7): agentes de IA, electrónica, CRM, ERP, ingeniería inversa,
 * juegos, programación, ciencia y seguridad (para protegerte).
 *   pnpm --filter @puzel/catalog categorias [--dry-run] [--no-scorecard] [--solo programas-base,terminal]
 * --solo: solo esas categorías (sus listas y proyectos conocidos); a las demás filas solo se les SUMAN esas, nada se quita.
 *
 * Junta repos de listas «awesome» del tema, de proyectos conocidos y de etiquetas de awesome-selfhosted, y los pasa por
 * la misma revisión del catálogo: que existan, que tengan actividad (no archivados, con cambios en 18 meses, ≥50★) y
 * que se sepa su licencia. Copyleft y NOASSERTION se marcan (quedan con su licencia), no se borran.
 * Solo consulta lo que no estaba ya en .cache/enriched.json (cuida la cuota de GitHub) y actualiza index.json en su
 * lugar, sin rehacerlo entero: no toca las demás filas más que para sumar las categorías nuevas que les tocan.
 */
import pLimit from 'p-limit'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import type { DiscoveredFile, EnrichedFile, ScorecardEntry } from '../src/cache-types'
import { CATEGORIAS_NUEVAS, categoriasPorTexto, conNuevas, permitido, tagDe } from '../src/categorias'
import { buildEntry, readEntry, scoreInputOf, writeEntry } from '../src/entry'
import { fetchBatch, fetchScorecard, normalize, waitRateLimit } from '../src/enrich'
import { fetchReadme, githubToken, repoId } from '../src/github'
import { toRow } from '../src/index-row'
import { programaBase } from '../src/programas-base'
import { extractRepoLinks } from '../src/markdown'
import type { OsvCache } from '../src/osv'
import { DATA_DIR, P, enforceCacheBudget, log, parseArgs, readJson, writeJson } from '../src/paths'
import { AppEntry, type IndexFile, type SourceName } from '../src/schema'
import { COPYLEFT, PERMISSIVE, exclusionReason } from '../src/score'

interface Candidato { repo: string; sources: Set<SourceName>; cats: Set<string> }

async function main() {
  const { flags } = parseArgs()
  const seco = !!flags['dry-run']
  const solo = typeof flags.solo === 'string' ? new Set(flags.solo.split(',')) : null
  if (solo) for (const id of solo) if (!CATEGORIAS_NUEVAS.some((c) => c.id === id)) throw new Error(`No conozco la categoría «${id}».`)
  /** Con --solo, a lo que ya estaba solo se le suman las categorías pedidas. */
  const juntar = (antes: readonly string[], nuevas: readonly string[]) => (solo ? [...new Set([...antes, ...nuevas.filter((id) => solo.has(id))])] : conNuevas(antes, nuevas))
  if (!githubToken()) throw new Error('Falta token de GitHub (CATALOG_TOKEN/GITHUB_TOKEN o `gh auth login`).')
  const disc = readJson<DiscoveredFile | null>(P.discovered, null)
  const enr = readJson<EnrichedFile | null>(P.enriched, null)
  const index = readJson<IndexFile | null>(P.index, null)
  if (!disc || !enr || !index) throw new Error('Faltan .cache/discovered.json, .cache/enriched.json o data/apps/index.json.')
  const sc = readJson<Record<string, ScorecardEntry>>(P.scorecard, {})
  const osv = readJson<OsvCache>(P.osv, { repos: {}, vulns: {} }).repos

  // 1) candidatos por categoría
  const cand = new Map<string, Candidato>()
  const sumar = (repo: string, src: SourceName, cat: string) => {
    const k = repo.toLowerCase()
    let c = cand.get(k)
    if (!c) cand.set(k, (c = { repo, sources: new Set(), cats: new Set() }))
    c.sources.add(src)
    c.cats.add(cat)
  }
  const porLista: Record<string, number> = {}
  for (const cat of CATEGORIAS_NUEVAS) {
    if (solo && !solo.has(cat.id)) continue
    for (const l of cat.listas) {
      const md = await fetchReadme(l.repo).catch(() => null)
      if (!md) {
        log(`  ⚠ ${l.repo}: README no disponible`)
        continue
      }
      const links = extractRepoLinks(md, l.sections, l.skip).filter((r) => r.toLowerCase() !== l.repo.toLowerCase() && !/\/awesome/i.test(r)).slice(0, l.max ?? Infinity)
      for (const r of links) sumar(r, l.source, cat.id)
      porLista[l.repo] = links.length
      log(`  ${cat.id} ← ${l.repo}: ${links.length}`)
    }
    for (const r of cat.semillas) sumar(r, 'curated', cat.id)
    if (cat.tagsSelfhosted) for (const d of Object.values(disc.repos)) if (d.sources.includes('awesome-selfhosted') && (d.tags ?? []).some((t) => cat.tagsSelfhosted!.test(t))) sumar(d.repo, 'awesome-selfhosted', cat.id)
  }
  log(`▶ ${cand.size} candidatos únicos`)

  // 2) a discovered.json (así `score` los conserva con su categoría en las próximas corridas)
  for (const c of cand.values()) {
    const k = c.repo.toLowerCase()
    const d = (disc.repos[k] ??= { repo: c.repo, sources: [] })
    for (const s of c.sources) if (!d.sources.includes(s)) d.sources.push(s)
    d.tags = [...new Set([...(d.tags ?? []), ...[...c.cats].map(tagDe)])]
  }

  // 3) solo se consulta lo que no estaba
  const canon = (k: string) => enr.aliases[k] ?? k
  const nuevos = [...cand.keys()].filter((k) => !enr.repos[canon(k)] && !enr.notFound.includes(k))
  log(`▶ GitHub: ${nuevos.length} repos nuevos a consultar (el resto ya estaba)`)
  const lim = pLimit(2)
  const lotes: string[][] = []
  for (let i = 0; i < nuevos.length; i += 20) lotes.push(nuevos.slice(i, i + 20))
  let fallidos = 0
  await Promise.all(
    lotes.map((b) =>
      lim(async () => {
        const { found, missing, failed } = await fetchBatch(b.map((k) => cand.get(k)!.repo), { onRateLimit: (rl) => waitRateLimit(rl, log) })
        for (const [k, raw] of found) {
          const e = normalize(raw)
          const c = e.full.toLowerCase()
          enr.repos[c] = e
          if (c !== k.toLowerCase()) enr.aliases[k.toLowerCase()] = c
        }
        enr.notFound.push(...missing.map((m) => m.toLowerCase()))
        fallidos += failed.length
      }),
    ),
  )
  if (fallidos) log(`  ⚠ ${fallidos} con error transitorio (se reintentan en la próxima corrida)`)

  // 4) Scorecard (no gasta cuota de GitHub) para los que no tienen YAML todavía
  if (!flags['no-scorecard']) {
    const faltan = [...new Set([...cand.keys()].map(canon))].filter((k) => enr.repos[k] && !sc[k] && !readEntry(repoId(enr.repos[k]!.full)))
    const sl = pLimit(8)
    await Promise.all(faltan.map((k) => sl(async () => void (sc[k] = await fetchScorecard(enr.repos[k]!.full)))))
    log(`  Scorecard: ${faltan.length} consultados`)
  }

  // 5) misma revisión del catálogo y entradas
  const filas = new Map(index.rows.map((r) => [r.id, r]))
  const now = new Date()
  const informe: Record<string, { candidatos: number; noExiste: number; prohibido: number; excluidos: Record<string, number>; revisados: number; nuevos: number; copyleft: number; otraLicencia: number; ejemplos: string[] }> = {}
  for (const cat of CATEGORIAS_NUEVAS) informe[cat.id] = { candidatos: 0, noExiste: 0, prohibido: 0, excluidos: {}, revisados: 0, nuevos: 0, copyleft: 0, otraLicencia: 0, ejemplos: [] }
  const hechos = new Set<string>()
  for (const [k, c] of cand) {
    for (const id of c.cats) informe[id]!.candidatos++
    const e = enr.repos[canon(k)]
    if (!e) {
      for (const id of c.cats) informe[id]!.noExiste++
      continue
    }
    const texto = `${e.full} ${e.description ?? ''} ${e.topics.join(' ')}`
    const cats = [...c.cats].filter((id) => {
      const ok = permitido(CATEGORIAS_NUEVAS.find((x) => x.id === id)!, texto)
      if (!ok) informe[id]!.prohibido++
      return ok
    })
    if (!cats.length) continue
    const reason = exclusionReason(scoreInputOf(e, sc[canon(k)], osv[canon(k)]), now) ?? (e.mirror ? 'mirror' : null)
    if (reason) {
      for (const id of cats) informe[id]!.excluidos[reason] = (informe[id]!.excluidos[reason] ?? 0) + 1
      continue
    }
    const id = repoId(e.full)
    if (hechos.has(id)) continue
    hechos.add(id)
    const prev = readEntry(id)
    const d = disc.repos[k] ?? disc.repos[canon(k)]
    // las de su lista, más las que reconoce lo que dice de sí mismo (sin las prohibidas)
    const todas = [...new Set([...cats, ...categoriasPorTexto({ name: e.full.split('/')[1]!, description: e.description, topics: e.topics, tags: d?.tags })])]
    let entry: AppEntry
    if (prev) {
      // ya estaba revisada: se le ponen la categoría y la fuente, sin rehacer sus números
      entry = { ...prev, categories: juntar(prev.categories, todas), sources: [...new Set([...prev.sources, ...c.sources])] }
    } else {
      entry = buildEntry({ e, sources: [...c.sources], tags: d?.tags, sc: sc[canon(k)], osv: osv[canon(k)], now })
      entry.categories = conNuevas(entry.categories, todas)
      for (const x of cats) informe[x]!.nuevos++
    }
    // los «programas de base» que se usan en la terminal lo dicen también en sus plataformas
    if (programaBase(entry.repo)?.terminal && !entry.platforms.includes('cli')) entry.platforms = ['cli', ...entry.platforms]
    const lic = entry.license ?? ''
    for (const x of cats) {
      const inf = informe[x]!
      inf.revisados++
      if (COPYLEFT.has(lic)) inf.copyleft++
      else if (!PERMISSIVE.has(lic)) inf.otraLicencia++
      if (inf.ejemplos.length < 6) inf.ejemplos.push(entry.repo)
    }
    if (!seco) writeEntry(entry)
    filas.set(entry.id, toRow(entry))
  }

  // 6) las que ya estaban en el catálogo y son de estos temas (por lo que dicen de sí mismas)
  let sumadas = 0
  for (const r of filas.values()) {
    if (hechos.has(r.id)) continue
    const y = join(DATA_DIR, `${r.id}.yml`)
    const prev = existsSync(y) ? AppEntry.safeParse(parseYaml(readFileSync(y, 'utf8'))) : null
    const d = disc.repos[r.r.toLowerCase()]
    // solo lo que dice de sí mismo: las marcas de lista (cat:) valen si pasó la revisión de arriba
    const nuevas = categoriasPorTexto({ name: r.r.split('/')[1]!, description: r.d, topics: prev?.success ? prev.data.metrics.topics : [], tags: d?.tags })
    const c = juntar(r.c, nuevas)
    if (c.join() === r.c.join()) continue
    r.c = c
    sumadas++
    if (prev?.success && !seco) writeEntry({ ...prev.data, categories: juntar(prev.data.categories, nuevas) })
  }
  log(`  ${sumadas} repos que ya estaban cambian sus categorías nuevas`)

  const rows = [...filas.values()].sort((a, b) => b.sc - a.sc || b.st - a.st)
  const bySource: Record<string, number> = {}
  for (const r of rows) for (const s of r.src) bySource[s] = (bySource[s] ?? 0) + 1
  const porCategoria = Object.fromEntries(CATEGORIAS_NUEVAS.map((c) => [c.id, rows.filter((r) => r.c.includes(c.id)).length]))
  if (!seco) {
    writeJson(P.discovered, disc)
    writeJson(P.enriched, enr)
    writeJson(P.scorecard, sc)
    writeJson(P.index, { ...index, generatedAt: new Date().toISOString(), stats: { ...index.stats, indexed: rows.length, bySource }, rows } satisfies IndexFile)
    // con --solo se conserva lo de las otras categorías
    const antes = solo ? readJson<{ porLista?: object; revision?: object }>(join(DATA_DIR, 'categorias.json'), {}) : {}
    const revision = solo ? { ...antes.revision, ...Object.fromEntries(Object.entries(informe).filter(([id]) => solo.has(id))) } : informe
    writeJson(join(DATA_DIR, 'categorias.json'), { generatedAt: new Date().toISOString(), porLista: { ...antes.porLista, ...porLista }, porCategoria, revision }, true)
  }
  log('✔ por categoría (en el índice):', JSON.stringify(porCategoria))
  for (const [id, x] of Object.entries(informe)) log(`  ${id}: ${x.candidatos} candidatos, ${x.revisados} pasan la revisión (${x.nuevos} nuevos, ${x.copyleft} copyleft, ${x.otraLicencia} otra licencia), ${x.noExiste} no existen, ${x.prohibido} fuera por su uso, excluidos ${JSON.stringify(x.excluidos)}`)
  enforceCacheBudget(log)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
