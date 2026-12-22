/**
 * Baja el README de los repos de las categorías que se afinan con él (categorias-readme.ts) y guarda SOLO su resumen
 * (título, primeros párrafos, encabezados) en .cache/readmes.json. Nunca se sube al repo.
 * Usa raw.githubusercontent.com en el SHA revisado: no gasta la cuota de la API de GitHub.
 *   pnpm --filter @puzel/catalog exec tsx scripts/readmes.ts [--a-la-vez 8]
 */
import pLimit from 'p-limit'
import { join } from 'node:path'
import type { EnrichedFile } from '../src/cache-types'
import { CATS_README, resumirReadme, type Resumen } from '../src/categorias-readme'
import { CACHE_DIR, P, log, parseArgs, readJson, writeJson } from '../src/paths'
import type { IndexFile } from '../src/schema'

export const READMES = join(CACHE_DIR, 'readmes.json')
type Cache = Record<string, Resumen & { sha: string }>

const elegir = (files: readonly string[]) => files.find((f) => /^readme\.md$/i.test(f)) ?? files.find((f) => /^readme(\.(markdown|mdx|rst|txt|org|adoc))?$/i.test(f)) ?? null

async function main() {
  const { flags } = parseArgs()
  const index = readJson<IndexFile | null>(P.index, null)
  const enr = readJson<EnrichedFile | null>(P.enriched, null)
  if (!index || !enr) throw new Error('Faltan data/apps/index.json o .cache/enriched.json')
  const cache = readJson<Cache>(READMES, {})
  const canon = (r: string) => enr.aliases[r.toLowerCase()] ?? r.toLowerCase()
  const todo = index.rows
    .filter((r) => r.c.some((c) => CATS_README.includes(c)) || r.c.includes('por-revisar'))
    .map((r) => ({ k: canon(r.r), e: enr.repos[canon(r.r)] }))
    .filter((x) => x.e?.headSha && cache[x.k]?.sha !== x.e.headSha)
  log(`▶ README por bajar: ${todo.length}`)
  const lim = pLimit(Number(flags['a-la-vez'] ?? 8))
  let hechos = 0
  let sin = 0
  await Promise.all(
    todo.map((x) =>
      lim(async () => {
        const f = elegir(x.e!.rootFiles ?? [])
        let md = ''
        if (f) {
          for (let i = 0; i < 3; i++) {
            try {
              const res = await fetch(`https://raw.githubusercontent.com/${x.e!.full}/${x.e!.headSha}/${encodeURIComponent(f)}`)
              if (res.ok) md = (await res.text()).slice(0, 60_000)
              if (res.ok || res.status === 404) break
            } catch {
              await new Promise((r) => setTimeout(r, 1000 * (i + 1)))
            }
          }
        }
        if (!md) sin++
        cache[x.k] = { ...resumirReadme(md), sha: x.e!.headSha! }
        if (++hechos % 500 === 0) {
          log(`  … ${hechos}/${todo.length}`)
          writeJson(READMES, cache)
        }
      }),
    ),
  )
  writeJson(READMES, cache)
  log(`✔ ${hechos} README resumidos (${sin} sin README)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
