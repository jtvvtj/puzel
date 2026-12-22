/**
 * Revisión semanal del catálogo: ¿siguen vivas las apps de data/apps/index.json?
 *
 * Pregunta a GitHub por lotes (GraphQL, un pedido por cada `lote` repos) y detecta:
 *   - no-responde: el repo se borró, pasó a privado o GitHub lo bloqueó;
 *   - archivado: su dueño lo dejó de solo lectura;
 *   - licencia: la licencia que dice GitHub ya no es la del catálogo;
 *   - movido: cambió de dueño o de nombre (GitHub redirige al nuevo).
 *
 * NUNCA borra nada: solo deja marcas en data/apps/revision-semanal.json, que una persona revisa en un PR.
 * Solo cuenta una respuesta clara. Si un pedido falla (corte, 5xx, límite de pedidos, un error raro de GraphQL),
 * la revisión entera se detiene sin proponer cambios (`SinRespuestaClara`); lo mismo si cambian «demasiadas» de
 * golpe: eso huele a falla de GitHub o del token, no a una semana de repos borrados.
 *
 * Sin dependencias de red propias: quien llama pasa `pedir` (en las pruebas, respuestas de mentira).
 */

export type Estado = 'no-responde' | 'archivado' | 'licencia' | 'movido'
/** Lo mínimo de una fila del índice (data/apps/index.json → rows). */
export interface Fila { id: string; r: string; l: string | null }
export interface Hallazgo { id: string; repo: string; estados: Estado[]; detalle: string; nuevoNombre?: string; licenciaAntes?: string | null; licenciaAhora?: string | null }
export interface Marca extends Omit<Hallazgo, 'id'> { desde: string }
export interface Marcas { v: 1; revisado: string | null; marcas: Record<string, Marca> }
export interface Respuesta { status: number; json: unknown; headers?: { get(n: string): string | null } }
export type Pedir = (metodo: 'GET' | 'POST', url: string, cuerpo?: unknown) => Promise<Respuesta>

export class SinRespuestaClara extends Error {}

const API = 'https://api.github.com'
export const ORDEN: Estado[] = ['no-responde', 'archivado', 'licencia', 'movido']
const NOMBRE = /^([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})$/
export const vacias = (): Marcas => ({ v: 1, revisado: null, marcas: {} })

interface Nodo { nameWithOwner: string; isArchived: boolean; isDisabled?: boolean; licenseInfo: { spdxId: string | null } | null }
const lic = (x: string | null | undefined) => (x ? x : null)

/** Lo que cambió en un repo que sí respondió. */
export function compara(f: Fila, n: Nodo): Hallazgo | null {
  const estados: Estado[] = []
  const partes: string[] = []
  const h: Hallazgo = { id: f.id, repo: f.r, estados, detalle: '' }
  if (n.isDisabled) {
    estados.push('no-responde')
    partes.push('GitHub lo tiene bloqueado')
  }
  if (n.isArchived) {
    estados.push('archivado')
    partes.push('archivado por su dueño (ya no recibe cambios)')
  }
  const antes = lic(f.l)
  const ahora = lic(n.licenseInfo?.spdxId)
  if (antes !== ahora) {
    estados.push('licencia')
    partes.push(`licencia: ${antes ?? 'ninguna'} → ${ahora ?? 'ninguna'}`)
    h.licenciaAntes = antes
    h.licenciaAhora = ahora
  }
  if (n.nameWithOwner.toLowerCase() !== f.r.toLowerCase()) {
    estados.push('movido')
    partes.push(`ahora es ${n.nameWithOwner}`)
    h.nuevoNombre = n.nameWithOwner
  }
  if (!estados.length) return null
  h.detalle = partes.join('; ')
  return h
}

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
export interface Opciones {
  lote?: number
  intentos?: number
  /** pausa entre reintentos (ms); en las pruebas, 0 */
  pausa?: number
  /** hasta cuánto se espera a que GitHub renueve el límite de pedidos antes de rendirse (ms) */
  esperaMax?: number
  log?: (m: string) => void
  dormir?: (ms: number) => Promise<void>
}

async function conReintentos(pedir: Pedir, metodo: 'GET' | 'POST', url: string, cuerpo: unknown, o: Required<Pick<Opciones, 'intentos' | 'pausa' | 'dormir'>>): Promise<Respuesta> {
  let ultimo = ''
  for (let i = 0; i < o.intentos; i++) {
    try {
      const r = await pedir(metodo, url, cuerpo)
      // 404 es una respuesta; 403/429 (límite), 5xx y cortes no lo son
      if (r.status === 200 || r.status === 404) return r
      ultimo = `HTTP ${r.status}`
    } catch (e) {
      ultimo = e instanceof Error ? e.message : String(e)
    }
    if (i < o.intentos - 1) await o.dormir(o.pausa * (i + 1))
  }
  throw new SinRespuestaClara(`${url}: ${ultimo}`)
}

/** Un lote por GraphQL. Devuelve los hallazgos y los repos que no aparecieron (hay que confirmarlos). */
export async function revisarLote(filas: Fila[], pedir: Pedir, o: Opciones = {}): Promise<{ hallazgos: Hallazgo[]; faltan: Fila[]; quedan: number | null; reinicia: string | null }> {
  const oo = { intentos: o.intentos ?? 3, pausa: o.pausa ?? 5000, dormir: o.dormir ?? esperar }
  const campos = filas
    .map((f, i) => {
      const m = NOMBRE.exec(f.r)
      if (!m) throw new SinRespuestaClara(`nombre de repo raro en el catálogo: ${f.r}`)
      return `r${i}: repository(owner: ${JSON.stringify(m[1])}, name: ${JSON.stringify(m[2])}) { nameWithOwner isArchived isDisabled licenseInfo { spdxId } }`
    })
    .join(' ')
  const r = await conReintentos(pedir, 'POST', `${API}/graphql`, { query: `query { ${campos} rateLimit { remaining resetAt } }` }, oo)
  const j = (r.json ?? {}) as { data?: Record<string, unknown> | null; errors?: { type?: string; message?: string }[] }
  const errores = j.errors ?? []
  if (r.status !== 200 || !j.data || errores.some((e) => e.type !== 'NOT_FOUND')) throw new SinRespuestaClara(`GraphQL: ${JSON.stringify(errores[0] ?? j).slice(0, 300)}`)
  const hallazgos: Hallazgo[] = []
  const faltan: Fila[] = []
  filas.forEach((f, i) => {
    const n = j.data![`r${i}`] as Nodo | null | undefined
    if (!n) return void faltan.push(f)
    const h = compara(f, n)
    if (h) hallazgos.push(h)
  })
  const rl = j.data.rateLimit as { remaining?: number; resetAt?: string } | undefined
  return { hallazgos, faltan, quedan: rl?.remaining ?? null, reinicia: rl?.resetAt ?? null }
}

/** GraphQL no lo encontró: la API REST lo confirma (404 = borrado o privado; si contesta, se mira lo que dice). */
export async function confirmar(f: Fila, pedir: Pedir, o: Opciones = {}): Promise<Hallazgo | null> {
  const r = await conReintentos(pedir, 'GET', `${API}/repos/${f.r}`, undefined, { intentos: o.intentos ?? 3, pausa: o.pausa ?? 5000, dormir: o.dormir ?? esperar })
  if (r.status === 404) return { id: f.id, repo: f.r, estados: ['no-responde'], detalle: 'no responde: se borró o pasó a privado' }
  const x = r.json as { full_name?: string; archived?: boolean; disabled?: boolean; license?: { spdx_id?: string | null } | null }
  if (!x?.full_name) throw new SinRespuestaClara(`REST sin datos para ${f.r}`)
  return compara(f, { nameWithOwner: x.full_name, isArchived: !!x.archived, isDisabled: !!x.disabled, licenseInfo: x.license ? { spdxId: x.license.spdx_id ?? null } : null })
}

/**
 * Revisa todas las filas. `tope` corta antes de confirmar por REST si ya hay demasiados que no aparecen
 * (así una caída de GitHub no gasta cientos de pedidos más).
 */
export async function revisar(filas: Fila[], pedir: Pedir, o: Opciones & { tope?: number } = {}): Promise<Hallazgo[]> {
  const lote = o.lote ?? 50
  const dormir = o.dormir ?? esperar
  const log = o.log ?? (() => {})
  const hallazgos: Hallazgo[] = []
  const faltan: Fila[] = []
  for (let i = 0; i < filas.length; i += lote) {
    const r = await revisarLote(filas.slice(i, i + lote), pedir, o)
    hallazgos.push(...r.hallazgos)
    faltan.push(...r.faltan)
    if (o.tope !== undefined && faltan.length > o.tope) throw new SinRespuestaClara(`${faltan.length} repos no aparecen en GraphQL (tope ${o.tope}): parece una falla de GitHub o del token`)
    // cuidar el límite: si quedan pocos puntos, esperar a que se renueve (o rendirse si falta mucho)
    if (r.quedan !== null && r.quedan < 20 && i + lote < filas.length) {
      const ms = r.reinicia ? Date.parse(r.reinicia) - Date.now() + 2000 : Number.POSITIVE_INFINITY
      if (!(ms <= (o.esperaMax ?? 15 * 60_000))) throw new SinRespuestaClara(`se acabó el límite de pedidos de GitHub (renueva ${r.reinicia ?? '¿?'})`)
      log(`límite de pedidos casi agotado: espero ${Math.ceil(ms / 1000)} s`)
      await dormir(Math.max(0, ms))
    }
    if ((i / lote) % 20 === 19) log(`  ${Math.min(i + lote, filas.length)}/${filas.length} revisados`)
  }
  for (const f of faltan) {
    const h = await confirmar(f, pedir, o)
    if (h) hallazgos.push(h)
  }
  for (const h of hallazgos) h.estados.sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b))
  return hallazgos
}

const mismaMarca = (a: Marca, h: Hallazgo) => a.estados.join() === h.estados.join() && a.detalle === h.detalle

/**
 * Junta lo de esta semana con las marcas anteriores: lo que ya estaba marcado igual conserva su fecha `desde`;
 * lo que volvió a estar bien se quita (y se lista como resuelto). Las marcas de apps que no están en `revisadas`
 * (una revisión parcial) se dejan como estaban; quitar las de apps que salieron del catálogo le toca a quien llama.
 */
export function combinar(previas: Marcas, hallazgos: Hallazgo[], revisadas: Fila[], hoy: string): { marcas: Marcas; nuevas: Hallazgo[]; resueltas: string[] } {
  const ids = new Set(revisadas.map((f) => f.id))
  const marcas: Record<string, Marca> = {}
  const nuevas: Hallazgo[] = []
  const porId = new Map(hallazgos.map((h) => [h.id, h]))
  for (const [id, m] of Object.entries(previas.marcas)) if (!ids.has(id) && !porId.has(id)) marcas[id] = m
  for (const h of hallazgos) {
    const { id, ...resto } = h
    const antes = previas.marcas[id]
    if (antes && mismaMarca(antes, h)) marcas[id] = { ...resto, desde: antes.desde }
    else (marcas[id] = { ...resto, desde: hoy }), nuevas.push(h)
  }
  const resueltas = Object.keys(previas.marcas).filter((id) => ids.has(id) && !porId.has(id))
  const orden = Object.fromEntries(Object.keys(marcas).sort().map((k) => [k, marcas[k]!]))
  return { marcas: { v: 1, revisado: hoy, marcas: orden }, nuevas, resueltas }
}

/** ¿Cambiaron demasiadas de golpe? (por defecto, más del 3 % de las revisadas) */
export const demasiadas = (nuevas: number, revisadas: number, proporcion = 0.03) => revisadas > 0 && nuevas > Math.max(3, Math.floor(revisadas * proporcion))

const COPYLEFT = /^(A?GPL|LGPL|MPL|EUPL|OSL|EPL|CC-BY-SA)/i
const QUE: Record<Estado, string> = { 'no-responde': 'No responde', archivado: 'Archivado', licencia: 'Cambió la licencia', movido: 'Cambió de dueño o nombre' }

/** El texto del PR, en español simple. */
export function informe(r: { nuevas: Hallazgo[]; resueltas: string[]; total: Marcas; revisadas: number }): string {
  const celda = (t: string) => t.replaceAll('|', '\\|')
  const fila = (h: Hallazgo) => {
    let nota = h.detalle
    if (h.estados.includes('licencia') && (!h.licenciaAhora || h.licenciaAhora === 'NOASSERTION' || COPYLEFT.test(h.licenciaAhora))) nota += ' (licencia dudosa o copyleft: queda marcada, no se borra)'
    return `| [${h.repo}](https://github.com/${h.repo}) | ${h.estados.map((e) => QUE[e]).join(', ')} | ${celda(nota)} |`
  }
  const partes = [
    `Revisión semanal del catálogo: ${r.revisadas} apps revisadas en GitHub.`,
    '',
    'Este cambio **no borra ninguna app**: solo deja marcas en `data/apps/revision-semanal.json` para decidir con calma. Las licencias dudosas o copyleft se marcan y se dejan.',
    '',
  ]
  if (r.nuevas.length) partes.push(`### Cambios nuevos (${r.nuevas.length})`, '', '| App | Qué pasó | Detalle |', '|---|---|---|', ...r.nuevas.map(fila), '')
  if (r.resueltas.length) partes.push(`### Volvieron a estar bien (${r.resueltas.length})`, '', r.resueltas.map((x) => `- ${x}`).join('\n'), '')
  const cuenta = Object.fromEntries(ORDEN.map((e) => [e, 0])) as Record<Estado, number>
  for (const m of Object.values(r.total.marcas)) for (const e of m.estados) cuenta[e]++
  partes.push(`Marcas en total: ${ORDEN.map((e) => `${QUE[e].toLowerCase()} ${cuenta[e]}`).join(' · ')}.`, '', 'Abierto por `.github/workflows/catalogo-semanal.yml`, que vuelve a revisar todo cada semana.')
  return `${partes.join('\n')}\n`
}

// ---------------------------------------------------------------- lo que ven las pantallas

/** Lo que una pantalla dice de una app marcada: se oculta (no responde: borrada, privada o bloqueada), su autor la
 *  dejó de mantener (archivada) o cambió su licencia (a `licencia`; null = ya no dice ninguna). Nunca borra nada del catálogo. */
export interface AvisoMarca { oculta: boolean; archivada: boolean; licenciaCambio: boolean; licencia: string | null }

const ESTADOS = new Set<string>(ORDEN)
const REPO = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/
/**
 * Lee data/apps/revision-semanal.json con cuidado (lo escribe un robot, pero se revisa igual): solo marcas con forma
 * válida. Devuelve un buscador por id del índice o por repo (`dueño/nombre`, sin distinguir mayúsculas).
 */
export function leerMarcas(x: unknown): (fila: { id: string; r: string }) => AvisoMarca | null {
  const porId = new Map<string, AvisoMarca>()
  const porRepo = new Map<string, AvisoMarca>()
  const m = (x && typeof x === 'object' && (x as Marcas).v === 1 ? (x as Marcas).marcas : null) ?? {}
  if (m && typeof m === 'object' && !Array.isArray(m)) {
    for (const [id, v] of Object.entries(m)) {
      if (!v || typeof v !== 'object' || !Array.isArray(v.estados)) continue
      const estados = v.estados.filter((e): e is Estado => typeof e === 'string' && ESTADOS.has(e))
      if (!estados.length) continue
      const ahora = typeof v.licenciaAhora === 'string' && /^[\w.+-]{1,60}$/.test(v.licenciaAhora) ? v.licenciaAhora : null
      const aviso: AvisoMarca = { oculta: estados.includes('no-responde'), archivada: estados.includes('archivado'), licenciaCambio: estados.includes('licencia'), licencia: ahora }
      if (!aviso.oculta && !aviso.archivada && !aviso.licenciaCambio) continue // «movido» solo: no cambia nada para quien la usa
      porId.set(id, aviso)
      if (typeof v.repo === 'string' && REPO.test(v.repo)) porRepo.set(v.repo.toLowerCase(), aviso)
    }
  }
  return (f) => porId.get(f.id) ?? porRepo.get(f.r.toLowerCase()) ?? null
}
