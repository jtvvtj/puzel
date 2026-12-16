/**
 * Arquetipos de infraestructura: agrupa las apps del catálogo por dónde corren y qué necesitan, y le pone precio a
 * cada grupo. Sale a `data/infra/arquetipos.json`.
 *
 *   tsx src/infra-cluster.ts            (usa .cache/enriched.json y .cache/infra-files.json; sin red)
 *
 * Todas las apps cuentan (también copyleft y sin licencia: solo se mira su configuración; nunca se borra ninguna).
 * Determinista: el mismo catálogo da los mismos arquetipos.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractFeatures } from './infra-features'
import { INFRA_FILES } from './infra-fetch'
import { loadPrecios, priceOf, type Precios, type Price } from './infra-price'
import { CACHE_DIR, DATA_DIR, ROOT, readJson } from './paths'

/**
 * Si una app trae varias formas de publicarse, cuál la define: las plataformas primero; un VPS con compose antes
 * que Heroku (muchos `app.json` son botones de antes de que Heroku quitara su plan gratis) y que Kubernetes (que
 * suele ser una opción extra para equipos grandes).
 */
export const HOST_PRIORITY = ['vercel', 'cloudflare', 'netlify', 'fly', 'render', 'railway', 'aws', 'gcp', 'firebase', 'vps', 'heroku', 'k8s'] as const

/** Repos que son solo infraestructura (charts de Helm, providers de Terraform, homelabs, recetas de compose): no son apps. */
export const DEPLOY_ONLY = /(^|[-_.])(terraform-provider|gitops|ansible)([-_.]|$)|^homelab$|^docker-compose-|-deployment$/i
/** «charts» solo si además el repo es de Kubernetes (si no, suele ser una librería de gráficos). */
export const HELM_CHARTS = /(^|[-_.])(helm-charts?|charts)$|-helm-chart$/i
/** Repos de configuración de servidores propios y de ejemplos de despliegue (por el nombre). */
const INFRA_REPO = /(^|[-_.])home-?(ops|lab|cluster)$|^(cluster|iac|dockerized|dockerfiles|docker|utils|lnmp|infra|infrastructure|dotfiles)$|-(cluster|k3s|examples)$|^examples$|boilerplates/i
/** Para Kubernetes, también por la descripción: GitOps, Flux, Talos, un clúster casero. */
const INFRA_DESC = /\b(gitops|flux(cd)?|talos|ansible)\b|home ?lab\b.*\b(cluster|kubernetes|k8s|k3s)|\b(kubernetes|k8s|k3s) cluster\b|deployment examples/i
export const isDeployOnly = (name: string, features: string[], description = '') =>
  DEPLOY_ONLY.test(name) || INFRA_REPO.test(name) || (features.includes('host:k8s') && (HELM_CHARTS.test(name) || INFRA_DESC.test(description)))
export const HOST_LABEL: Record<string, string> = { vercel: 'Vercel', cloudflare: 'Cloudflare', netlify: 'Netlify', fly: 'Fly.io', render: 'Render', railway: 'Railway', aws: 'AWS', gcp: 'Google Cloud', firebase: 'Firebase', heroku: 'Heroku', k8s: 'Kubernetes', vps: 'un VPS (Docker Compose)' }

/** Familia del framework (lo que importa para dónde corre). */
export const FAMILY: Record<string, string> = {
  nextjs: 'nextjs', nuxt: 'js-ssr', sveltekit: 'js-ssr', remix: 'js-ssr', astro: 'js-static', vite: 'js-static', angular: 'js-static',
  expo: 'mobile', 'react-native': 'mobile', flutter: 'mobile', electron: 'desktop', tauri: 'desktop',
  nestjs: 'node-api', hono: 'node-api', express: 'node-api', fastify: 'node-api',
  django: 'python', fastapi: 'python', flask: 'python', rails: 'ruby', laravel: 'php', symfony: 'php', phoenix: 'elixir', spring: 'jvm', dotnet: 'dotnet', go: 'go', rust: 'rust',
}
export const FAMILY_LABEL: Record<string, string> = {
  nextjs: 'Next.js', 'js-ssr': 'Nuxt/SvelteKit/Remix', 'js-static': 'Frontend JS (Vite/Astro)', mobile: 'App móvil (backend)', desktop: 'App de escritorio (servicios)',
  'node-api': 'API en Node', python: 'Python', ruby: 'Rails', php: 'PHP', elixir: 'Phoenix', jvm: 'Java/Spring', dotnet: '.NET', go: 'Go', rust: 'Rust', otro: 'App',
}
/** Rasgos que definen el arquetipo (los demás —correo, pagos, IA por API— se informan como frecuentes). */
export const CORE = new Set(['svc:postgres', 'svc:mysql', 'svc:mongodb', 'svc:sqlite', 'svc:redis', 'svc:s3', 'svc:search', 'svc:queue', 'svc:clickhouse', 'svc:realtime', 'svc:worker', 'svc:ai-local', 'cf:d1', 'cf:kv', 'cf:r2', 'cf:durable-objects', 'cf:queues'])
export const SVC_LABEL: Record<string, string> = {
  'svc:postgres': 'Postgres', 'svc:mysql': 'MySQL', 'svc:mongodb': 'MongoDB', 'svc:sqlite': 'SQLite', 'svc:redis': 'Redis', 'svc:s3': 'archivos (S3)', 'svc:search': 'búsqueda',
  'svc:queue': 'colas', 'svc:clickhouse': 'ClickHouse', 'svc:realtime': 'tiempo real', 'svc:worker': 'worker', 'svc:ai-local': 'IA local', 'cf:d1': 'D1', 'cf:kv': 'KV', 'cf:r2': 'R2',
  'cf:durable-objects': 'Durable Objects', 'cf:queues': 'Queues', 'svc:email': 'correo', 'svc:payments': 'pagos', 'svc:ai': 'IA por API', 'svc:auth': 'login', 'svc:cron': 'tareas programadas',
  'svc:observability': 'monitoreo', 'svc:supabase': 'Supabase',
}

export interface AppInfra {
  id: string
  repo: string
  stars: number
  license: string | null
  host: string
  family: string
  core: string[]
  features: string[]
}

export interface Arquetipo {
  id: string
  nombre: string
  host: string
  familia: string
  servicios: string[]
  frecuentes: { rasgo: string; parte: number }[]
  apps: number
  /** cuántas apps son exactamente así (el resto se fundió por parecido) */
  exactas: number
  ejemplos: { repo: string; estrellas: number; licencia: string | null }[]
  precio: Price
}

export function appInfra(row: { id: string; r: string; st: number; l: string | null; s?: string[]; p?: string[]; d?: string }, features: string[]): AppInfra | null {
  // solo apps web o de servidor: la config web de una CLI, app de escritorio o móvil suele ser la de su sitio
  if (row.p?.length && !row.p.some((x) => x === 'web' || x === 'server')) return null
  if (isDeployOnly(row.r.split('/')[1] ?? '', features, row.d)) return null
  const hosts = features.filter((f) => f.startsWith('host:')).map((f) => f.slice(5))
  const host = HOST_PRIORITY.find((h) => hosts.includes(h))
  if (!host) return null
  const fw = features.find((f) => f.startsWith('fw:'))?.slice(3)
  return { id: row.id, repo: row.r, stars: row.st, license: row.l, host, family: (fw && FAMILY[fw]) || 'otro', core: features.filter((f) => CORE.has(f)).sort(), features }
}

const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a)
  const B = new Set(b)
  const inter = [...A].filter((x) => B.has(x)).length
  const uni = new Set([...A, ...B]).size
  return uni ? inter / uni : 1
}

export const keyOf = (a: Pick<AppInfra, 'host' | 'family' | 'core'>) => `${a.host}|${a.family}|${a.core.join('+')}`

/**
 * Agrupa por (hosting, familia, servicios). Un grupo de menos de `min` apps se funde con el grupo grande más parecido
 * **del mismo hosting**: primero de la misma familia (o «otro»), y si no hay, de cualquier familia (el nombre del
 * arquetipo sale de la mayoría, así que no se tergiversa). Si su hosting no tiene ningún grupo grande, queda como
 * arquetipo propio aunque sea chico. Nunca cambia dónde corre una app y ninguna app con infra real queda afuera.
 */
export function cluster(apps: AppInfra[], min = 5): Map<string, AppInfra[]> & { sueltas?: AppInfra[] } {
  const groups = new Map<string, AppInfra[]>()
  for (const a of apps) groups.set(keyOf(a), [...(groups.get(keyOf(a)) ?? []), a])
  const big = [...groups.entries()].filter(([, v]) => v.length >= min).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  const out: Map<string, AppInfra[]> & { sueltas?: AppInfra[] } = new Map(big)
  out.sueltas = []
  const small = [...groups.entries()].filter(([, v]) => v.length < min).sort((a, b) => a[0].localeCompare(b[0]))
  // los chicos de un hosting sin grupos grandes se juntan entre ellos (un arquetipo por hosting y familia)
  for (const [k, members] of small) {
    const [host, family, coreStr] = k.split('|') as [string, string, string]
    const core = coreStr ? coreStr.split('+') : []
    let best: string | null = null
    let bestScore = -Infinity
    for (const [bk, bv] of big) {
      const [bh, bf, bc] = bk.split('|') as [string, string, string]
      if (bh !== host) continue
      const bcore = bc ? bc.split('+') : []
      const superset = core.every((c) => bcore.includes(c))
      const score = (bf === family ? 60 : bf === 'otro' ? 30 : 0) + (superset ? 50 : 0) + jaccard(core, bcore) * 20 + Math.min(bv.length, 500) / 1000
      if (score > bestScore) ((bestScore = score), (best = bk))
    }
    if (best) out.set(best, [...out.get(best)!, ...members])
    else {
      const own = `${host}|${family}|`
      out.set(own, [...(out.get(own) ?? []), ...members])
    }
  }
  return out
}

export function nombre(host: string, family: string, core: string[]): string {
  const svcs = core.map((c) => SVC_LABEL[c] ?? c)
  return `${FAMILY_LABEL[family] ?? 'App'} en ${HOST_LABEL[host] ?? host}${svcs.length ? ` + ${svcs.join(' + ')}` : ''}`
}

export function buildArquetipos(apps: AppInfra[], precios: Precios, min = 5): Arquetipo[] {
  return [...cluster(apps, min).entries()].map(([k, members]) => {
    const [host, , coreStr] = k.split('|') as [string, string, string]
    const core = coreStr ? coreStr.split('+') : []
    // el nombre sale de la mayoría de sus apps (un grupo chico fundido no le cambia el nombre a nadie)
    const fam = new Map<string, number>()
    for (const m of members) fam.set(m.family, (fam.get(m.family) ?? 0) + 1)
    const [topFam, topN] = [...fam.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!
    const family = topN / members.length > 0.5 ? topFam : 'otro'
    const count = new Map<string, number>()
    for (const m of members) for (const f of m.features) if (f.startsWith('svc:') && !CORE.has(f)) count.set(f, (count.get(f) ?? 0) + 1)
    const frecuentes = [...count.entries()].map(([rasgo, n]) => ({ rasgo, parte: Math.round((n / members.length) * 100) / 100 })).filter((x) => x.parte >= 0.25).sort((a, b) => b.parte - a.parte)
    // ejemplos: primero las apps que son exactamente así (no fundidas), luego por estrellas
    const exact = (m: AppInfra) => keyOf(m) === k
    const ejemplos = [...members].sort((a, b) => Number(exact(b)) - Number(exact(a)) || b.stars - a.stars).slice(0, 5).map((m) => ({ repo: m.repo, estrellas: m.stars, licencia: m.license }))
    const exactas = members.filter(exact).length
    return {
      id: k.replace(/[|+:]/g, '-').replace(/-+/g, '-').replace(/-$/, ''),
      nombre: nombre(host, family, core),
      host,
      familia: family,
      servicios: core,
      frecuentes,
      apps: members.length,
      exactas,
      ejemplos,
      precio: priceOf(host, [...core, ...frecuentes.filter((f) => f.parte >= 0.5).map((f) => f.rasgo)], precios),
    }
  }).sort((a, b) => b.apps - a.apps)
}

async function main() {
  const rows = readJson<{ rows: { id: string; r: string; st: number; l: string | null; s?: string[]; p?: string[]; d?: string; lang?: string | null }[] }>(join(DATA_DIR, 'index.json'), { rows: [] }).rows
  const enriched = readJson<{ repos: Record<string, { rootFiles?: string[] | null; deps?: string[] | null }> }>(join(CACHE_DIR, 'enriched.json'), { repos: {} })
  const byLower = new Map(Object.entries(enriched.repos).map(([k, v]) => [k.toLowerCase(), v]))
  const texts = readJson<Record<string, Record<string, string>>>(INFRA_FILES, {})
  const apps: AppInfra[] = []
  const appOf: Record<string, string> = {}
  for (const r of rows) {
    const e = byLower.get(r.r.toLowerCase())
    const feats = extractFeatures({ rootFiles: e?.rootFiles, deps: e?.deps, stack: r.s, language: r.lang, files: texts[r.id] }, { skipOptionalEnv: true }).features
    const a = appInfra(r, feats)
    if (a) apps.push(a)
  }
  const precios = loadPrecios()
  const arqs = buildArquetipos(apps, precios)
  const byKey = new Map(arqs.map((a) => [a.id, a]))
  for (const [k, members] of cluster(apps)) for (const m of members) appOf[m.id] = k.replace(/[|+:]/g, '-').replace(/-+/g, '-').replace(/-$/, '')
  void byKey
  writeFileSync(join(ROOT, 'data', 'infra', 'arquetipos.json'), JSON.stringify({ generatedAt: new Date().toISOString(), precios: precios.revisado, apps: apps.length, arquetipos: arqs, appArquetipo: appOf }) + '\n')
  console.log(`✔ ${arqs.length} arquetipos de ${apps.length} apps con infra (de ${rows.length})`)
  for (const a of arqs.slice(0, 25)) console.log(`  ${String(a.apps).padStart(4)}  ${a.nombre}  · admin US$${a.precio.administrada.total.join('/')} · vps US$${a.precio.vps.total.join('/')}`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
