/**
 * RECLASIFICAR — vuelve a decidir las categorías de TODO el catálogo sin IA y sin adivinar por la descripción:
 *   pnpm --filter @puzel/catalog exec tsx scripts/reclasificar.ts [--dry-run] [--sin-red] [--lote 20]
 *
 *  - Las de siempre (tienda, blog, panel, chat…), por los temas de GitHub y las etiquetas de awesome-selfhosted.
 *  - Las de todo tipo (electrónica, juegos, programación…), por sus listas, proyectos conocidos y temas.
 *  - Las de IA (apps con IA, agentes, aprendizaje automático y sus subcategorías, herramientas para IA) y las de dinero
 *    (ERP, finanzas personales), además por los paquetes que declara cada repo. Para eso lee de GitHub, con GraphQL y
 *    en lotes, solo los manifiestos (package.json, pyproject.toml, requirements.txt, setup.py, go.mod, Cargo.toml) de
 *    los repos que tienen algo que ver con IA, y guarda solo los nombres de paquetes en .cache/manifiestos.json.
 *  - Lo dudoso queda «por-revisar».
 * No toca métricas ni puntajes. Actualiza data/apps/index.json y los YAML que existan.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import type { DiscoveredFile, EnrichedFile } from '../src/cache-types'
import { CATEGORIAS_NUEVAS, CATEGORIA_IDS, categoriasDe } from '../src/categorias'
import { CATS_IA, IDS_DECIDIDOS, POR_REVISAR, archivosAPedir, necesitaDe, categoriasDecididas, lectorDe, pareceDinero, pareceIA } from '../src/categorias-ia'
import { CATS_DE_SIEMPRE, categoriasPorTemas } from '../src/categorias-temas'
import { CATS_README, veredicto, type Resumen } from '../src/categorias-readme'
import { writeEntry } from '../src/entry'
import { ghGraphql, sleep } from '../src/github'
import { CACHE_DIR, DATA_DIR, P, log, parseArgs, readJson, writeJson } from '../src/paths'
import { AppEntry, type IndexFile, type IndexRow } from '../src/schema'

export const MANIFIESTOS_CACHE = join(CACHE_DIR, 'manifiestos.json')
type Manif = Record<string, { sha: string | null; deps: string[]; archivos: string[] }>
type Blob = { text: string | null; byteSize: number; isBinary: boolean } | null

const q = (s: string) => JSON.stringify(s)

async function leerManifiestos(items: { k: string; owner: string; name: string; sha: string; files: string[] }[]): Promise<Manif> {
  const partes = items.map((it, i) => `r${i}: repository(owner: ${q(it.owner)}, name: ${q(it.name)}) { ${it.files.map((f, j) => `f${j}: object(expression: ${q(`${it.sha}:${f}`)}) { ... on Blob { text byteSize isBinary } }`).join(' ')} }`)
  const res = await ghGraphql<Record<string, Record<string, Blob> | null>>(`query { rateLimit { remaining resetAt } ${partes.join('\n')} }`, {}, { log })
  const out: Manif = {}
  items.forEach((it, i) => {
    const r = res.data?.[`r${i}`]
    if (!r) return
    const deps = new Set<string>()
    const archivos: string[] = []
    it.files.forEach((f, j) => {
      const b = r[`f${j}`]
      if (!b?.text || b.isBinary || b.byteSize > 2_000_000) return
      const leer = lectorDe(f)
      if (!leer) return
      archivos.push(f)
      for (const d of leer(b.text)) deps.add(d)
    })
    out[it.k] = { sha: it.sha, deps: [...deps], archivos }
  })
  const rl = (res.data as { rateLimit?: { remaining: number; resetAt: string } } | undefined)?.rateLimit
  if (rl && rl.remaining < 200) {
    const w = Math.max(0, new Date(rl.resetAt).getTime() - Date.now()) + 5000
    log(`  ↻ cuota GraphQL baja (${rl.remaining}); esperando ${Math.round(w / 1000)}s`)
    await sleep(w)
  }
  return out
}

async function main() {
  const { flags } = parseArgs()
  const seco = !!flags['dry-run']
  const lote = Number(flags.lote ?? 20)
  const index = readJson<IndexFile | null>(P.index, null)
  const enr = readJson<EnrichedFile | null>(P.enriched, null)
  const disc = readJson<DiscoveredFile | null>(P.discovered, null)
  if (!index || !enr || !disc) throw new Error('Faltan data/apps/index.json, .cache/enriched.json o .cache/discovered.json.')
  const man = readJson<Manif>(MANIFIESTOS_CACHE, {})
  // resúmenes de README (scripts/readmes.ts); sin ellos, la segunda pasada deja todo como estaba
  const readmes = readJson<Record<string, Resumen>>(join(CACHE_DIR, 'readmes.json'), {})
  const conReadme = Object.keys(readmes).length > 0
  const canon = (r: string) => enr.aliases[r.toLowerCase()] ?? r.toLowerCase()
  const semillas = Object.fromEntries(CATEGORIAS_NUEVAS.map((c) => [c.id, c.semillas.map((s) => s.toLowerCase())]))
  const datos = (r: IndexRow) => {
    const e = enr.repos[canon(r.r)]
    const d = disc.repos[r.r.toLowerCase()] ?? disc.repos[canon(r.r)]
    return { e, topics: (e?.topics ?? []).map((t) => t.toLowerCase()), tags: d?.tags ?? [] }
  }

  // 1) manifiestos de los que tienen algo que ver con IA o dinero (y no se leyeron ya en ese mismo SHA)
  const todo = index.rows
    .map((r) => ({ r, ...datos(r) }))
    .filter((x) => x.e?.headSha && (pareceIA({ topics: x.topics, deps: x.e.deps, tags: x.tags }) || pareceDinero({ topics: x.topics, tags: x.tags }) || x.r.c.some((c) => ['agentes', 'ai', 'erp', 'finance', 'crm-erp'].includes(c)) || Object.values(semillas).some((s) => s.includes(x.r.r.toLowerCase()))))
    .filter((x) => man[canon(x.r.r)]?.sha !== x.e!.headSha)
    .map((x) => ({ k: canon(x.r.r), owner: x.e!.full.split('/')[0]!, name: x.e!.full.split('/')[1]!, sha: x.e!.headSha!, files: archivosAPedir(x.e!.rootFiles ?? []) }))
  const conArchivos = todo.filter((x) => x.files.length)
  for (const x of todo) if (!x.files.length) man[x.k] = { sha: x.sha, deps: [], archivos: [] }
  log(`▶ manifiestos: ${conArchivos.length} repos por leer (${todo.length - conArchivos.length} sin manifiestos en la raíz)`)
  if (!flags['sin-red']) {
    for (let i = 0; i < conArchivos.length; i += lote) {
      try {
        Object.assign(man, await leerManifiestos(conArchivos.slice(i, i + lote)))
      } catch (err) {
        log(`  ⚠ lote ${i / lote + 1}: ${(err as Error).message.slice(0, 200)} (se reintenta en la próxima corrida)`)
      }
      if ((i / lote) % 10 === 9) {
        log(`  … ${i + lote}/${conArchivos.length}`)
        if (!seco) writeJson(MANIFIESTOS_CACHE, man)
      }
    }
    if (!seco) writeJson(MANIFIESTOS_CACHE, man)
  }

  // 2) decidir todo de nuevo
  const quitar = new Set<string>([...CATS_DE_SIEMPRE, ...CATEGORIA_IDS, ...IDS_DECIDIDOS, 'ai'])
  const motivos: Record<string, Record<string, string>> = {}
  let cambian = 0
  let yamls = 0
  for (const r of index.rows) {
    const { e, topics, tags } = datos(r)
    const m = man[canon(r.r)]
    // los paquetes que leímos nosotros (sin los de desarrollo); si no, los del package.json que ya estaban
    const deps = m?.archivos.length ? m.deps : (e?.deps ?? null)
    const name = r.r.split('/')[1]!
    const de = categoriasDecididas({ repo: r.r, deps, topics, tags, semillas })
    const nuevas = categoriasDe({ name, description: r.d, topics, tags }).filter((c) => !IDS_DECIDIDOS.includes(c))
    const resto = r.c.filter((c) => !quitar.has(c))
    const otras = [...nuevas, ...de.cats.filter((x) => x !== POR_REVISAR)]
    let c = [...new Set([...nuevas, ...de.cats, ...categoriasPorTemas(topics, tags, otras), ...resto])]
    // segunda pasada: en las categorías que no llegaban a 85 %, el README confirma, descarta o deja la duda
    const rs = readmes[canon(r.r)]
    let dudosa = false
    for (const cat of [...c]) {
      if (!conReadme || !CATS_README.includes(cat)) continue
      const v = veredicto(cat, rs)
      if (v === 'si') continue
      c = c.filter((x) => x !== cat && !(cat === 'aprendizaje-automatico' && x.startsWith('ia-')))
      if (v === 'duda') dudosa = true
    }
    if (dudosa && !c.includes(POR_REVISAR)) c.push(POR_REVISAR)
    if (CATS_IA.some((x) => c.includes(x))) c.push('ai')
    // tenía categorías y ya no queda ninguna con señales claras: se marca para revisar, no se inventa
    if (!c.length && r.c.length) c = [POR_REVISAR]
    if (Object.keys(de.motivos).length) motivos[r.r] = de.motivos
    const nx = necesitaDe(c).length ? necesitaDe(c) : undefined
    if (c.join() === r.c.join() && (r.nx ?? []).join() === (nx ?? []).join()) continue
    cambian++
    r.c = c
    if (nx) r.nx = nx
    else delete r.nx
    const y = join(DATA_DIR, `${r.id}.yml`)
    if (!seco && existsSync(y)) {
      const prev = AppEntry.safeParse(parseYaml(readFileSync(y, 'utf8')))
      if (prev.success) {
        const { necesita: _n, ...resto2 } = prev.data
        writeEntry({ ...resto2, categories: c, ...(nx ? { necesita: nx } : {}) })
        yamls++
      }
    }
  }
  const porCategoria: Record<string, number> = {}
  for (const r of index.rows) for (const c of r.c) porCategoria[c] = (porCategoria[c] ?? 0) + 1
  log(`✔ ${cambian} filas cambian (${yamls} YAML reescritos)`)
  log(JSON.stringify(Object.fromEntries(Object.entries(porCategoria).sort((a, b) => b[1] - a[1]))))
  if (!seco) {
    writeJson(P.index, { ...index, generatedAt: new Date().toISOString() } satisfies IndexFile)
    writeJson(join(CACHE_DIR, 'motivos.json'), motivos)
    const prev = readJson<Record<string, unknown>>(join(DATA_DIR, 'categorias.json'), {})
    writeJson(join(DATA_DIR, 'categorias.json'), { ...prev, reclasificadoEn: new Date().toISOString(), porCategoriaFinal: porCategoria }, true)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
