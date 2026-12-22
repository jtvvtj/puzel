/**
 * Benchmark sin agente: `puzel infra` dejando una app fuera. Para cada app del catálogo con hosting conocido:
 * se rearman los arquetipos sin ella, se le ocultan los rasgos de hosting (host:* y los de Cloudflare cf:*) y se mira
 * si su hosting real sale como opción 1 o entre las 3 opciones. Se compara con adivinar siempre el más común.
 *
 *   pnpm --filter @puzel/bench exec tsx src/offline/infra.ts [--sample N] [--out archivo.json]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { appInfra, buildArquetipos, type AppInfra } from '../../../catalog/src/infra-cluster'
import { extractFeatures } from '../../../catalog/src/infra-features'
import { INFRA_FILES } from '../../../catalog/src/infra-fetch'
import { loadPrecios } from '../../../catalog/src/infra-price'
import { CACHE_DIR, DATA_DIR, readJson } from '../../../catalog/src/paths'
import { loadInfraData, projectFromFeatures, recommendFor } from '../../../puzel/src/infra'

const argv = process.argv.slice(2)
const arg = (k: string) => {
  const i = argv.indexOf(`--${k}`)
  return i >= 0 ? argv[i + 1] : undefined
}

type Row = { id: string; r: string; st: number; l: string | null; s?: string[]; p?: string[]; d?: string; lang?: string | null }
const rows = readJson<{ rows: Row[] }>(join(DATA_DIR, 'index.json'), { rows: [] }).rows
const enriched = readJson<{ repos: Record<string, { rootFiles?: string[] | null; deps?: string[] | null }> }>(join(CACHE_DIR, 'enriched.json'), { repos: {} })
const byLower = new Map(Object.entries(enriched.repos).map(([k, v]) => [k.toLowerCase(), v]))
const texts = readJson<Record<string, Record<string, string>>>(INFRA_FILES, {})
const apps: AppInfra[] = []
for (const r of rows) {
  const e = byLower.get(r.r.toLowerCase())
  const feats = extractFeatures({ rootFiles: e?.rootFiles, deps: e?.deps, stack: r.s, language: r.lang, files: texts[r.id] }, { skipOptionalEnv: true }).features
  const a = appInfra(r, feats)
  if (a) apps.push(a)
}

// muestra reproducible (por id) si se pide
const sample = Number(arg('sample') ?? 0)
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261)
const tested = sample ? [...apps].sort((a, b) => hash(a.id) - hash(b.id)).slice(0, sample) : apps

const precios = loadPrecios()
const base = loadInfraData()
const t0 = Date.now()
let top1 = 0
let top3 = 0
let majority = 0
const byHost = new Map<string, { n: number; top1: number; top3: number }>()
const byFamily = new Map<string, { n: number; top1: number; top3: number }>()
const misses = new Map<string, number>()
for (const app of tested) {
  const others = apps.filter((a) => a !== app)
  const arquetipos = buildArquetipos(others, precios)
  // el más común sin la app: lo que acertaría «adivinar siempre lo mismo»
  const counts = new Map<string, number>()
  for (const a of others) counts.set(a.host, (counts.get(a.host) ?? 0) + 1)
  const common = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]![0]
  const hidden = app.features.filter((f) => !f.startsWith('host:') && !f.startsWith('cf:'))
  const res = recommendFor(projectFromFeatures(hidden), { ...base, arquetipos }, { limit: 3 })
  const hosts = res.picks.map((p) => p.arquetipo.host)
  const h1 = hosts[0] === app.host
  const h3 = hosts.includes(app.host)
  top1 += Number(h1)
  top3 += Number(h3)
  majority += Number(common === app.host)
  for (const [m, k] of [[byHost, app.host], [byFamily, app.family]] as const) {
    const c = m.get(k) ?? { n: 0, top1: 0, top3: 0 }
    c.n++
    c.top1 += Number(h1)
    c.top3 += Number(h3)
    m.set(k, c)
  }
  if (!h1) misses.set(`${app.host} → ${hosts[0] ?? 'nada'}`, (misses.get(`${app.host} → ${hosts[0] ?? 'nada'}`) ?? 0) + 1)
}
const pct = (x: number, n: number) => Math.round((x / n) * 1000) / 10
const table = (m: Map<string, { n: number; top1: number; top3: number }>) =>
  [...m.entries()].sort((a, b) => b[1].n - a[1].n).map(([k, c]) => ({ grupo: k, apps: c.n, opcion1: pct(c.top1, c.n), entre3: pct(c.top3, c.n) }))
const out = {
  fecha: new Date().toISOString(),
  apps: tested.length,
  total: apps.length,
  segundos: Math.round((Date.now() - t0) / 1000),
  opcion1: pct(top1, tested.length),
  entre3: pct(top3, tested.length),
  adivinarElMasComun: pct(majority, tested.length),
  porHosting: table(byHost),
  porFamilia: table(byFamily),
  erroresMasComunes: [...misses.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => ({ real_y_propuesto: k, apps: n })),
}
const file = arg('out') ?? join(homedir(), 'comparaciones', 'benchmarks', 'offline', 'infra.json')
mkdirSync(dirname(file), { recursive: true })
writeFileSync(file, JSON.stringify(out, null, 2))
console.log(`infra dejando una app fuera: ${out.apps} apps · opción 1 ${out.opcion1} % · entre 3 ${out.entre3} % · adivinar el más común ${out.adivinarElMasComun} % (${out.segundos} s) → ${file}`)
console.table(out.porHosting)
