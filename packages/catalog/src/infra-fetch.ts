/**
 * Lee de GitHub el contenido de la configuración de infra de cada app del catálogo (solo los archivos que su raíz ya
 * mostró que existen, en el SHA revisado) y guarda **solo los rasgos extraídos** (`infra-features.ts`), no los archivos.
 * Todas las apps: también copyleft y sin licencia (solo se lee su config; no se copia código; nunca se borra ninguna).
 *
 *   tsx src/infra-fetch.ts [--batch 30] [--limit N]     reanudable: salta las apps ya leídas
 */
import { existsSync, statfsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ghGraphql, sleep } from './github'
import { extractFeatures, type InfraFeatures } from './infra-features'
import { CACHE_DIR, DATA_DIR, readJson, writeJson } from './paths'

export const INFRA_CONFIG = join(CACHE_DIR, 'infra-config.json')
/** Texto de los archivos de configuración (solo config de infra, recortado): permite re-extraer rasgos sin red. */
export const INFRA_FILES = join(CACHE_DIR, 'infra-files.json')

/** Archivos de configuración de infra que vale la pena leer (por nombre en la raíz). */
export const CONFIG_FILE = /^((docker-)?compose\.ya?ml|wrangler\.(toml|json|jsonc)|vercel\.json|fly\.toml|render\.ya?ml|netlify\.toml|railway\.(json|toml)|app\.json|Procfile|\.env\.(example|sample|template)|example\.env|\.env\.local\.example)$/i

export interface InfraConfigEntry extends InfraFeatures {
  sha: string
  files: string[]
}

type Cache = { generatedAt: string; apps: Record<string, InfraConfigEntry> }
type Enriched = { repos: Record<string, { headSha?: string | null; rootFiles?: string[] | null; deps?: string[] | null }> }
type Blob = { text: string | null; byteSize: number; isBinary: boolean } | null

const q = (s: string) => JSON.stringify(s)

export function configQuery(items: { owner: string; name: string; sha: string; files: string[] }[]): string {
  const parts = items.map((it, i) => {
    const objs = it.files.map((f, k) => `f${k}: object(expression: ${q(`${it.sha}:${f}`)}) { ... on Blob { text byteSize isBinary } }`).join(' ')
    return `r${i}: repository(owner: ${q(it.owner)}, name: ${q(it.name)}) { ${objs} }`
  })
  return `query { rateLimit { remaining resetAt } ${parts.join('\n')} }`
}

const freeGb = (p: string) => {
  const s = statfsSync(p)
  return (Number(s.bavail) * Number(s.bsize)) / 1024 ** 3
}

async function main() {
  const argv = process.argv.slice(2)
  const arg = (k: string) => (argv.includes(`--${k}`) ? Number(argv[argv.indexOf(`--${k}`) + 1]) : undefined)
  const batch = arg('batch') ?? 30
  const limit = arg('limit') ?? Infinity
  const enriched = readJson<Enriched>(join(CACHE_DIR, 'enriched.json'), { repos: {} })
  const rows = readJson<{ rows: { id: string; r: string; s?: string[]; lang?: string | null }[] }>(join(DATA_DIR, 'index.json'), { rows: [] }).rows
  const byLower = new Map(Object.entries(enriched.repos).map(([k, v]) => [k.toLowerCase(), v]))
  const cache = readJson<Cache>(INFRA_CONFIG, { generatedAt: '', apps: {} })
  const texts = readJson<Record<string, Record<string, string>>>(INFRA_FILES, {})
  const todo = rows
    .map((r) => ({ row: r, e: byLower.get(r.r.toLowerCase()) }))
    .filter((x) => x.e?.headSha && /^[0-9a-f]{40}$/.test(x.e.headSha) && !cache.apps[x.row.id])
    .map((x) => ({ ...x, files: (x.e!.rootFiles ?? []).filter((f) => CONFIG_FILE.test(f)) }))
    .filter((x) => x.files.length)
    .slice(0, limit)
  console.log(`▶ ${todo.length} apps con configuración por leer (ya leídas: ${Object.keys(cache.apps).length})`)
  for (let i = 0; i < todo.length; i += batch) {
    if (existsSync('/mnt/c') && freeGb('/mnt/c') < 1.5) {
      console.error('⏹ C: bajo 1,5 GB libres: me detengo (lo leído queda guardado).')
      break
    }
    const chunk = todo.slice(i, i + batch)
    const res = await ghGraphql<Record<string, Record<string, Blob> | null> & { rateLimit?: { remaining: number; resetAt: string } }>(
      configQuery(chunk.map((c) => ({ owner: c.row.r.split('/')[0]!, name: c.row.r.split('/')[1]!, sha: c.e!.headSha!, files: c.files }))),
      {},
      { serverRetries: 2, log: (m) => console.log(m) },
    )
    chunk.forEach((c, k) => {
      const repo = res.data?.[`r${k}`]
      if (!repo) return
      const files: Record<string, string> = {}
      c.files.forEach((f, j) => {
        const b = repo[`f${j}`]
        if (b && !b.isBinary && b.text && b.byteSize < 200_000) files[f] = b.text.slice(0, 20_000)
      })
      texts[c.row.id] = files
      const feats = extractFeatures({ rootFiles: c.e!.rootFiles, deps: c.e!.deps, stack: c.row.s, language: c.row.lang, files })
      cache.apps[c.row.id] = { sha: c.e!.headSha!, files: Object.keys(files), ...feats }
    })
    cache.generatedAt = new Date().toISOString()
    writeJson(INFRA_CONFIG, cache)
    writeJson(INFRA_FILES, texts)
    const rl = res.data?.rateLimit
    console.log(`  ${Math.min(i + batch, todo.length)}/${todo.length}${rl ? ` · quedan ${rl.remaining} puntos` : ''}`)
    if (rl && rl.remaining < 200) await sleep(Math.max(1000, new Date(rl.resetAt).getTime() - Date.now() + 3000))
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
