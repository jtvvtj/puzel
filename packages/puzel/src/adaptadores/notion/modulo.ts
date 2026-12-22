/**
 * Guardar y leer filas de una base de datos de Notion (https://developers.notion.com/reference/post-page y
 * https://developers.notion.com/reference/query-a-data-source). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: el token de la conexión nunca debe llegar al navegador.
 *
 *   import { crearPagina, consultar, titulo, numero, opcion } from './conexiones/notion.ts'
 *   await crearPagina({ Nombre: titulo('Pedido #12'), Monto: numero(15990), Estado: opcion('Nuevo') })
 *   const { paginas } = await consultar({ filtro: { property: 'Estado', select: { equals: 'Nuevo' } } })
 *
 * Los nombres de las columnas (Nombre, Monto…) tienen que ser los de TU base, tal cual.
 * Claves en .env: NOTION_TOKEN (obligatoria: notion.so/profile/integrations → crea una conexión interna → copia la
 * clave) y NOTION_BASE_ID (obligatoria: el enlace o el id de la base). IMPORTANTE: en Notion abre la base → «…» →
 * Conexiones → agrega tu conexión; si no, Notion responde que no la encuentra. NOTION_FUENTE_ID (opcional) solo si la
 * base tiene varias fuentes de datos.
 * Usa la versión 2026-03-11 de la API (cabecera Notion-Version). Límite (revisado 2026-12-21): unas 3 llamadas por
 * segundo en promedio (180 por minuto); si te pasas, 429. Textos de hasta 2000 caracteres por bloque de texto.
 * Costo de la API: sin confirmar en esta revisión.
 */
type Env = Record<string, string | undefined>
const VERSION = '2026-03-11'

/** Para probar con un servidor de mentira se acepta NOTION_URL, pero solo en este computador. */
function base(env: Env) {
  const u = env.NOTION_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return u
  return 'https://api.notion.com'
}

function tokenDe(env: Env) {
  const t = env.NOTION_TOKEN?.trim()
  if (!t) throw new Error('Notion: falta NOTION_TOKEN en .env (notion.so/profile/integrations → crea una conexión interna → copia su clave).')
  if (/\s/.test(t)) throw new Error('Notion: NOTION_TOKEN no puede tener espacios. Cópialo de nuevo.')
  return t
}

/** Saca el id (32 letras y números) de un enlace de Notion o de un id con o sin guiones. */
export function idDe(valor: string): string | null {
  const sinQuery = valor.trim().split(/[?#]/)[0] ?? ''
  const m = sinQuery.replace(/-/g, '').match(/([0-9a-fA-F]{32})$/)
  if (!m) return null
  const h = m[1]!.toLowerCase()
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

interface ErrorNotion { object?: string; status?: number; code?: string; message?: string }

async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const token = tokenDe(env)
  let r: Response
  try {
    r = await fetch(`${base(env)}/v1${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${token}`, 'notion-version': VERSION, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (e) {
    throw new Error(`Notion: no se pudo conectar (${(e as Error).name === 'TimeoutError' ? 'tardó más de 15 segundos' : 'revisa tu internet'}).`)
  }
  const j = (await r.json().catch(() => null)) as (T & ErrorNotion) | null
  const codigo = j?.object === 'error' ? j.code : undefined
  if (r.status === 429 || codigo === 'rate_limited') throw new Error(`Notion: muchas llamadas seguidas (unas 3 por segundo como máximo); espera ${Number(r.headers.get('retry-after')) || 1} segundos.`)
  if (r.status === 401 || codigo === 'unauthorized') throw new Error('Notion: el token no sirve (401). Revisa NOTION_TOKEN en .env.')
  if (r.status === 404 || codigo === 'object_not_found') throw new Error('Notion: no encuentra la base. Revisa NOTION_BASE_ID y comparte la base con tu conexión (en la base: «…» → Conexiones).')
  if (r.status === 403 || codigo === 'restricted_resource') throw new Error('Notion: tu conexión no tiene permiso para esto (403). Revisa sus capacidades (leer, insertar contenido).')
  if (!r.ok || !j || codigo) throw new Error(`Notion no lo hizo (${codigo ?? r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}

const fuentes = new Map<string, string>()
/** La fuente de datos de la base (desde la versión 2025-09-03 las filas viven en «fuentes de datos» dentro de la base). */
export async function fuenteDeDatos(env: Env = process.env): Promise<string> {
  tokenDe(env)
  if (env.NOTION_FUENTE_ID?.trim()) {
    const id = idDe(env.NOTION_FUENTE_ID)
    if (!id) throw new Error('Notion: NOTION_FUENTE_ID no tiene la forma de un id de Notion (32 letras y números).')
    return id
  }
  const crudo = env.NOTION_BASE_ID?.trim()
  if (!crudo) throw new Error('Notion: falta NOTION_BASE_ID en .env (abre la base en Notion, «Copiar enlace», y pégalo).')
  const baseId = idDe(crudo)
  if (!baseId) throw new Error('Notion: NOTION_BASE_ID no tiene un id de Notion (32 letras y números). Pega el enlace de la base.')
  const llave = `${base(env)} ${baseId}`
  const guardada = fuentes.get(llave)
  if (guardada) return guardada
  const b = await llamar<{ data_sources?: { id: string; name?: string }[] }>('GET', `/databases/${baseId}`, undefined, env)
  const lista = b.data_sources ?? []
  if (!lista.length) throw new Error('Notion: esa base no tiene fuentes de datos. ¿Es una base de datos y no una página?')
  if (lista.length > 1) throw new Error(`Notion: la base tiene ${lista.length} fuentes de datos (${lista.map((x) => x.name ?? x.id).join(', ')}). Pon en NOTION_FUENTE_ID el id de la que quieres usar.`)
  fuentes.set(llave, lista[0]!.id)
  return lista[0]!.id
}

// --- Valores de las columnas, con el formato de Notion ---
export type Propiedad = Record<string, unknown>
const TEXTO_MAX = 2000
const textoRico = (t: string, que: string) => {
  if (typeof t !== 'string') throw new Error(`Notion: ${que} tiene que ser texto.`)
  if (t.length > TEXTO_MAX) throw new Error(`Notion: ${que} tiene más de ${TEXTO_MAX} caracteres.`)
  return [{ type: 'text', text: { content: t } }]
}
/** La columna principal (la de tipo «Título»). */
export const titulo = (t: string): Propiedad => ({ title: textoRico(t, 'el título') })
/** Una columna de texto. */
export const texto = (t: string): Propiedad => ({ rich_text: textoRico(t, 'el texto') })
/** Una columna de número. */
export const numero = (n: number | null): Propiedad => {
  if (n !== null && !Number.isFinite(n)) throw new Error('Notion: el número no es válido.')
  return { number: n }
}
/** Una columna de selección: el nombre de la opción. */
export const opcion = (nombre: string | null): Propiedad => {
  if (nombre !== null && (!nombre.trim() || nombre.length > 100)) throw new Error('Notion: la opción va con texto y de 100 caracteres como máximo.')
  return { select: nombre === null ? null : { name: nombre } }
}
/** Una columna de casilla. */
export const casilla = (v: boolean): Propiedad => ({ checkbox: !!v })
/** Una columna de fecha: 'AAAA-MM-DD' o fecha y hora ISO; `fin` para un rango. */
export const fecha = (inicio: string, fin?: string): Propiedad => {
  const ok = (x: string) => /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(x)
  if (!ok(inicio) || (fin !== undefined && !ok(fin))) throw new Error("Notion: la fecha va como '2026-12-21' (o con hora, en formato ISO).")
  return { date: { start: inicio, ...(fin ? { end: fin } : {}) } }
}

/** Agrega una fila (página) a la base. `propiedades`: { 'Nombre de la columna': titulo('…'), … }. */
export async function crearPagina(propiedades: Record<string, Propiedad>, env: Env = process.env): Promise<{ id: string; url: string }> {
  const nombres = Object.keys(propiedades ?? {})
  if (!nombres.length) throw new Error('Notion: la fila necesita al menos una columna (por ejemplo la del título).')
  if (nombres.some((k) => !k.trim() || k.length > 200)) throw new Error('Notion: cada columna va con su nombre, tal cual está en la base.')
  const fuente = await fuenteDeDatos(env)
  const p = await llamar<{ id: string; url: string }>('POST', '/pages', { parent: { type: 'data_source_id', data_source_id: fuente }, properties: propiedades }, env)
  return { id: p.id, url: p.url }
}

export interface Consulta {
  /** Filtro con el formato de Notion, por ejemplo { property: 'Estado', select: { equals: 'Nuevo' } }. */
  filtro?: Record<string, unknown>
  /** Orden con el formato de Notion (ver la documentación oficial de «Query a data source»). */
  orden?: Record<string, unknown>[]
  /** Para la página siguiente: el `siguiente` de la respuesta anterior. */
  cursor?: string
  /** Cuántas filas traer (1 a 100). */
  cantidad?: number
}
export interface Fila { id: string; url: string; propiedades: Record<string, unknown> }

/** El valor simple de una columna: texto, número, opción, casilla o fecha (el resto, tal cual lo da Notion). */
export function valorDe(p: unknown): unknown {
  const v = p as { type?: string; [k: string]: unknown }
  if (!v || typeof v !== 'object' || !v.type) return p
  const dato = v[v.type]
  if (v.type === 'title' || v.type === 'rich_text') return ((dato as { plain_text?: string }[] | undefined) ?? []).map((x) => x.plain_text ?? '').join('')
  if (v.type === 'select' || v.type === 'status') return (dato as { name?: string } | null)?.name ?? null
  if (v.type === 'multi_select') return ((dato as { name?: string }[] | undefined) ?? []).map((x) => x.name)
  if (v.type === 'date') return (dato as { start?: string } | null)?.start ?? null
  return dato
}

/** Lee filas de la base, con filtro y orden opcionales. `siguiente` no es null si hay más. */
export async function consultar(c: Consulta = {}, env: Env = process.env): Promise<{ paginas: Fila[]; siguiente: string | null }> {
  const cantidad = c.cantidad ?? 100
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) throw new Error('Notion: la cantidad va entera, de 1 a 100.')
  if (c.cursor !== undefined && !/^[A-Za-z0-9-]{1,100}$/.test(c.cursor)) throw new Error('Notion: el cursor no tiene la forma esperada; usa el `siguiente` de la respuesta anterior.')
  const fuente = await fuenteDeDatos(env)
  const r = await llamar<{ results?: { id: string; url: string; properties?: Record<string, unknown> }[]; has_more?: boolean; next_cursor?: string | null }>('POST', `/data_sources/${fuente}/query`, {
    page_size: cantidad,
    ...(c.filtro ? { filter: c.filtro } : {}),
    ...(c.orden ? { sorts: c.orden } : {}),
    ...(c.cursor ? { start_cursor: c.cursor } : {}),
  }, env)
  return {
    paginas: (r.results ?? []).map((p) => ({ id: p.id, url: p.url, propiedades: Object.fromEntries(Object.entries(p.properties ?? {}).map(([k, v]) => [k, valorDe(v)])) })),
    siguiente: r.has_more ? (r.next_cursor ?? null) : null,
  }
}
