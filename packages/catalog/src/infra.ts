/**
 * Infraestructura de cada app del catálogo, por los archivos de su raíz y sus dependencias (ya guardados en la caché
 * de `enrich`): no clona ni ejecuta nada. Se usa en TODAS las apps (también copyleft y sin licencia: solo se mira
 * qué archivos tienen, no se copia código). Sale a `data/apps/infra.json` aparte, sin tocar el índice del catálogo.
 *
 *   tsx src/infra.ts            regenera data/apps/infra.json desde .cache/enriched.json
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CACHE_DIR, DATA_DIR } from './paths'

export const INFRA_IDS = ['cloudflare', 'vercel', 'netlify', 'fly', 'render', 'railway', 'heroku', 'aws', 'gcp', 'firebase', 'supabase', 'docker', 'kubernetes', 'iac'] as const
export type InfraId = (typeof INFRA_IDS)[number]

export const INFRA_LABEL: Record<InfraId, string> = {
  cloudflare: 'Cloudflare',
  vercel: 'Vercel',
  netlify: 'Netlify',
  fly: 'Fly.io',
  render: 'Render',
  railway: 'Railway',
  heroku: 'Heroku (Procfile)',
  aws: 'AWS',
  gcp: 'Google Cloud',
  firebase: 'Firebase',
  supabase: 'Supabase',
  docker: 'Docker Compose',
  kubernetes: 'Kubernetes',
  iac: 'Terraform/Pulumi',
}

const RULES: { id: InfraId; files?: RegExp[]; deps?: RegExp[] }[] = [
  { id: 'cloudflare', files: [/^wrangler\.(toml|json|jsonc)$/i], deps: [/^wrangler$/, /^@cloudflare\/(workers-types|vite-plugin|next-on-pages|workers-oauth-provider)$/, /^@opennextjs\/cloudflare$/] },
  { id: 'vercel', files: [/^vercel\.json$/i], deps: [/^@vercel\/(analytics|speed-insights|node|edge|kv|postgres|blob|functions)$/] },
  { id: 'netlify', files: [/^netlify\.toml$/i], deps: [/^@netlify\//] },
  { id: 'fly', files: [/^fly\.toml$/i] },
  { id: 'render', files: [/^render\.ya?ml$/i] },
  { id: 'railway', files: [/^railway\.(json|toml)$/i] },
  { id: 'heroku', files: [/^Procfile$/, /^app\.json$/] },
  { id: 'aws', files: [/^sst\.config\.(ts|js)$/, /^cdk\.json$/, /^serverless\.ya?ml$/, /^samconfig\.toml$/, /^amplify\.yml$/, /^copilot$/], deps: [/^sst$/, /^aws-cdk-lib$/, /^serverless$/] },
  { id: 'gcp', files: [/^app\.yaml$/, /^cloudbuild\.ya?ml$/] },
  { id: 'firebase', files: [/^firebase\.json$/, /^\.firebaserc$/], deps: [/^firebase-tools$/] },
  { id: 'supabase', files: [/^supabase$/], deps: [/^@supabase\/(supabase-js|ssr)$/] },
  { id: 'docker', files: [/^(docker-)?compose\.ya?ml$/i] },
  { id: 'kubernetes', files: [/^(helm|charts|k8s|kubernetes)$/i] },
  { id: 'iac', files: [/^(terraform|pulumi)$/i, /\.tf$/, /^Pulumi\.ya?ml$/], deps: [/^@pulumi\//] },
]

export function detectInfra(rootFiles: string[] | null | undefined, deps: string[] | null | undefined): InfraId[] {
  const files = rootFiles ?? []
  const d = deps ?? []
  return RULES.filter((r) => r.files?.some((re) => files.some((f) => re.test(f))) || r.deps?.some((re) => d.some((x) => re.test(x)))).map((r) => r.id)
}

/** «owner__repo» → infra detectada (solo las que tienen alguna). */
export function buildInfraIndex(enriched: { repos: Record<string, { rootFiles?: string[] | null; deps?: string[] | null }> }): Record<string, InfraId[]> {
  const out: Record<string, InfraId[]> = {}
  for (const [full, r] of Object.entries(enriched.repos)) {
    const inf = detectInfra(r.rootFiles, r.deps)
    if (inf.length) out[full.replace('/', '__')] = inf
  }
  return out
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const enriched = JSON.parse(readFileSync(join(CACHE_DIR, 'enriched.json'), 'utf8'))
  const rows = (JSON.parse(readFileSync(join(DATA_DIR, 'index.json'), 'utf8')) as { rows: { id: string }[] }).rows
  const byLower = new Map(rows.map((r) => [r.id.toLowerCase(), r.id]))
  const raw = buildInfraIndex(enriched)
  const out: Record<string, InfraId[]> = {}
  for (const [id, inf] of Object.entries(raw)) {
    const real = byLower.get(id.toLowerCase())
    if (real) out[real] = inf
  }
  writeFileSync(join(DATA_DIR, 'infra.json'), JSON.stringify({ generatedAt: new Date().toISOString(), apps: out }) + '\n')
  const count: Record<string, number> = {}
  for (const inf of Object.values(out)) for (const i of inf) count[i] = (count[i] ?? 0) + 1
  console.log(`✔ ${Object.keys(out).length} de ${rows.length} apps con infra →`, count)
}
