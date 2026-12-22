/**
 * Para «Apps ya hechas» sin foto de su sitio: baja el README de cada app del catálogo y anota en data/apps/vistas.json
 * solo las direcciones de sus primeras capturas (readme-vista.ts) y, en programas de terminal, su primer ejemplo de uso.
 * Así el motor no baja el README cada vez. Usa raw.githubusercontent.com en el SHA revisado (no gasta la cuota de la API).
 * Lo que no cambió de SHA no se vuelve a bajar.
 *   pnpm --filter @puzel/catalog exec tsx scripts/vistas.ts [--a-la-vez 8] [--limit 50] [--force]
 */
import pLimit from 'p-limit'
import { join } from 'node:path'
import type { EnrichedFile } from '../src/cache-types'
import { DATA_DIR, P, log, parseArgs, readJson, writeJson } from '../src/paths'
import { ejemploDeTerminal, imagenesDelReadme } from '../src/readme-vista'
import type { IndexFile } from '../src/schema'

export const VISTAS = join(DATA_DIR, 'vistas.json')
export interface Vista {
  /** commit con que se miró (10 letras) */
  s: string
  /** imágenes del README, en orden de preferencia */
  i?: string[]
  /** ejemplo de uso de terminal (texto, nunca se ejecuta) */
  e?: string
}
export interface VistasFile { v: 1; generatedAt: string; apps: Record<string, Vista> }

const elegir = (files: readonly string[]) => files.find((f) => /^readme\.md$/i.test(f)) ?? files.find((f) => /^readme\.(markdown|mdx)$/i.test(f)) ?? null

async function main() {
  const { flags } = parseArgs()
  const index = readJson<IndexFile | null>(P.index, null)
  const enr = readJson<EnrichedFile | null>(P.enriched, null)
  if (!index || !enr) throw new Error('Faltan data/apps/index.json o .cache/enriched.json')
  const previo = readJson<VistasFile | null>(VISTAS, null)?.apps ?? {}
  const canon = (r: string) => enr.aliases[r.toLowerCase()] ?? r.toLowerCase()
  const filas = index.rows.map((r) => ({ r, e: enr.repos[canon(r.r)] }))
  const apps: Record<string, Vista> = {}
  const todo: typeof filas = []
  for (const x of filas) {
    const s = (x.e?.headSha ?? x.r.sha ?? 'HEAD').slice(0, 10)
    const ya = previo[x.r.r]
    // el ejemplo de terminal depende de la categoría: si pasó a ser de terminal, se vuelve a mirar
    if (!flags.force && ya && ya.s === s && (!x.r.c.includes('terminal') || ya.e !== undefined || !ya.i)) apps[x.r.r] = ya
    else todo.push(x)
  }
  const lote = flags.limit ? todo.slice(0, Number(flags.limit)) : todo
  log(`▶ README por mirar: ${lote.length} (de ${filas.length}; ${filas.length - todo.length} sin cambios)`)
  const lim = pLimit(Number(flags['a-la-vez'] ?? 8))
  let hechos = 0
  let conImagen = 0
  let conEjemplo = 0
  await Promise.all(
    lote.map((x) =>
      lim(async () => {
        const ref = x.e?.headSha ?? 'HEAD'
        const full = x.e?.full ?? x.r.r
        const f = elegir(x.e?.rootFiles ?? []) ?? 'README.md'
        let md = ''
        for (let i = 0; i < 3; i++) {
          try {
            const res = await fetch(`https://raw.githubusercontent.com/${full}/${ref}/${encodeURIComponent(f)}`, { signal: AbortSignal.timeout(20_000) })
            if (res.ok) md = (await res.text()).slice(0, 200_000)
            if (res.ok || res.status === 404) break
          } catch {
            await new Promise((r) => setTimeout(r, 1000 * (i + 1)))
          }
        }
        const v: Vista = { s: ref.slice(0, 10) }
        const i = md ? imagenesDelReadme(md, { full, ref }) : []
        if (i.length) (v.i = i), conImagen++
        if (md && x.r.c.includes('terminal')) {
          const e = ejemploDeTerminal(md)
          v.e = e ?? ''
          if (e) conEjemplo++
        }
        apps[x.r.r] = v
        if (++hechos % 500 === 0) {
          log(`  … ${hechos}/${lote.length}`)
          writeJson(VISTAS, { v: 1, generatedAt: new Date().toISOString(), apps: { ...previo, ...apps } } satisfies VistasFile)
        }
      }),
    ),
  )
  // sin --limit, solo quedan las del catálogo de hoy
  const final = flags.limit ? { ...previo, ...apps } : apps
  writeJson(VISTAS, { v: 1, generatedAt: new Date().toISOString(), apps: Object.fromEntries(Object.entries(final).sort(([a], [b]) => a.localeCompare(b))) } satisfies VistasFile)
  log(`✔ ${hechos} README mirados: ${conImagen} con imagen, ${conEjemplo} con ejemplo de terminal`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
