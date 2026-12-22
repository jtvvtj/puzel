/**
 * Revisión semanal del catálogo (la lógica y sus pruebas están en src/revision-semanal.ts).
 *   pnpm --filter @puzel/catalog revision [--escribir] [--informe salida.md] [--solo N] [--repos a/b,c/d] [--proporcion 0.03] [--lote 50]
 *
 * Sin --escribir solo muestra lo que encontró. Con --escribir guarda data/apps/revision-semanal.json (nunca borra apps).
 * --informe escribe el texto del PR solo si hay algo que proponer.
 * Salida: 0 = listo (con o sin cambios), 1 = se negó (GitHub no contestó claro o cambiaron demasiadas), 2 = mal uso.
 * Token: GITHUB_TOKEN / GH_TOKEN / CATALOG_TOKEN o `gh auth token` (nunca se escribe a disco).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { githubToken } from '../src/github'
import { DATA_DIR, parseArgs } from '../src/paths'
import { combinar, demasiadas, informe, revisar, SinRespuestaClara, vacias, type Fila, type Marcas, type Pedir } from '../src/revision-semanal'

const { flags } = parseArgs()
const num = (k: string, d: number) => {
  const v = flags[k]
  if (v === undefined) return d
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0) {
    console.error(`--${k} necesita un número`)
    process.exit(2)
  }
  return n
}
const token = githubToken()
if (!token) {
  console.error('::error::Falta un token de GitHub (GITHUB_TOKEN o gh auth login).')
  process.exit(2)
}
const INDICE = join(DATA_DIR, 'index.json')
const MARCAS = join(DATA_DIR, 'revision-semanal.json')
const todas = (JSON.parse(readFileSync(INDICE, 'utf8')) as { rows: Fila[] }).rows.map(({ id, r, l }) => ({ id, r, l }))
let filas = todas
if (typeof flags.repos === 'string') {
  const quiero = new Set(flags.repos.split(',').map((x) => x.trim().toLowerCase()))
  filas = todas.filter((f) => quiero.has(f.r.toLowerCase()))
} else if (flags.solo) filas = todas.slice(0, num('solo', 50))
const parcial = filas.length !== todas.length
const previas: Marcas = existsSync(MARCAS) ? JSON.parse(readFileSync(MARCAS, 'utf8')) : vacias()
// en una revisión completa, las marcas de apps que ya salieron del catálogo se van
if (!parcial) {
  const ids = new Set(todas.map((f) => f.id))
  previas.marcas = Object.fromEntries(Object.entries(previas.marcas).filter(([id]) => ids.has(id)))
}
const proporcion = num('proporcion', 0.03)
const tope = Math.max(3, Math.floor(filas.length * proporcion))

const pedir: Pedir = async (metodo, url, cuerpo) => {
  const r = await fetch(url, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'puzel-catalogo-semanal', ...(cuerpo ? { 'content-type': 'application/json' } : {}) },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
    signal: AbortSignal.timeout(60_000),
  })
  return { status: r.status, json: await r.json().catch(() => null), headers: r.headers }
}

console.log(`Revisando ${filas.length} de ${todas.length} apps del catálogo…`)
try {
  const hallazgos = await revisar(filas, pedir, { lote: num('lote', 50), tope, log: console.log })
  const hoy = new Date().toISOString().slice(0, 10)
  const r = combinar(previas, hallazgos, filas, hoy)
  for (const h of r.nuevas) console.log(`nuevo  ${h.repo}: ${h.detalle}`)
  for (const id of r.resueltas) console.log(`bien   ${id}`)
  console.log(`${hallazgos.length} con algo raro (${r.nuevas.length} nuevos, ${r.resueltas.length} volvieron a estar bien) de ${filas.length}`)
  if (demasiadas(r.nuevas.length, filas.length, proporcion)) {
    console.error(`::error::${r.nuevas.length} apps cambiaron de golpe (tope ${tope}): parece una falla de GitHub, no borrados reales. No propongo nada.`)
    process.exit(1)
  }
  const cambio = r.nuevas.length > 0 || r.resueltas.length > 0 || Object.keys(previas.marcas).length !== Object.keys(r.marcas.marcas).length
  if (flags.escribir && cambio) {
    writeFileSync(MARCAS, `${JSON.stringify(r.marcas, null, 1)}\n`)
    console.log(`guardado ${MARCAS}`)
  }
  if (typeof flags.informe === 'string' && cambio) writeFileSync(flags.informe, informe({ nuevas: r.nuevas, resueltas: r.resueltas, total: r.marcas, revisadas: filas.length }))
} catch (e) {
  if (!(e instanceof SinRespuestaClara)) throw e
  console.error(`::error::GitHub no contestó claro; no propongo nada: ${e.message}`)
  process.exit(1)
}
