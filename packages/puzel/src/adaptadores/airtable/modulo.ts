/**
 * Airtable (https://airtable.com/developers/web/api/introduction): usar una base de Airtable como base de datos simple:
 * listar registros de una tabla y crear registros nuevos. Lo agregó Puzel desde la Tienda de conexiones. Va en el
 * servidor de tu app: el token nunca debe llegar al navegador.
 *
 *   import { listarRegistros, crearRegistros } from './conexiones/airtable.ts'
 *   await crearRegistros('Pedidos', [{ Cliente: 'Ana', Producto: 'Pan amasado', Cantidad: 3 }])
 *   const pedidos = await listarRegistros('Pedidos', { vista: 'Pendientes', max: 50 })   // [{ id, creado, campos }]
 *
 * Claves en .env: AIRTABLE_TOKEN (token personal, se crea en https://airtable.com/create/tokens con los permisos
 * data.records:read y data.records:write y acceso a tu base) y AIRTABLE_BASE_ID (empieza con «app», sale en la
 * dirección de la base: airtable.com/appXXXXXXXX/…).
 * Límites (revisado 2026-12-21, https://airtable.com/developers/web/api/rate-limits y
 * https://support.airtable.com/docs/managing-api-call-limits-in-airtable):
 * - 5 pedidos por segundo por base (y 50 por segundo sumando todo lo de tu token). Si te pasas responde 429 y hay que
 *   esperar 30 segundos. Este módulo espera solo 0,2 segundos entre un pedido y otro para no pasarse.
 * - Plan gratis: 1.000 llamadas al mes por espacio de trabajo (después de un mes de gracia, que se da una sola vez, se
 *   bloquean hasta el mes siguiente). Plan Team: 100.000 al mes. Business: sin tope mensual.
 * - Se crean hasta 10 registros por pedido (el módulo los manda de a 10 solo). Ese número sale en el foro oficial de
 *   Airtable; en la referencia de la API: pendiente de confirmar.
 */

type Env = Record<string, string | undefined>
export type Campos = Record<string, unknown>
export interface Registro { id: string; creado: string; campos: Campos }

/** Para probar con un servidor de mentira se acepta AIRTABLE_URL, pero solo en este computador. */
export function direccion(env: Env = process.env) {
  const u = env.AIRTABLE_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.airtable.com'
}

function credenciales(env: Env) {
  const token = env.AIRTABLE_TOKEN?.trim()
  if (!token) throw new Error('Airtable: falta AIRTABLE_TOKEN en .env (créalo en airtable.com/create/tokens con data.records:read y data.records:write, y dale acceso a tu base).')
  if (/\s/.test(token)) throw new Error('Airtable: AIRTABLE_TOKEN tiene espacios; cópialo de nuevo completo.')
  const base = env.AIRTABLE_BASE_ID?.trim()
  if (!base) throw new Error('Airtable: falta AIRTABLE_BASE_ID en .env (empieza con «app»: está en la dirección de tu base, airtable.com/appXXXXXXXX/…).')
  if (!/^app[A-Za-z0-9]{14}$/.test(base)) throw new Error('Airtable: AIRTABLE_BASE_ID no se ve bien: empieza con «app» y tiene 17 letras y números (cópialo de la dirección de tu base).')
  return { token, base }
}

function tablaRuta(tabla: string) {
  const t = String(tabla ?? '').trim()
  if (!t || t.length > 200 || /[\r\n]/.test(t) || t === '.' || t === '..') throw new Error('Airtable: escribe el nombre de la tabla tal como sale en tu base (o su id, que empieza con «tbl»).')
  return encodeURIComponent(t)
}

/** Espera entre pedidos a la misma base para no pasar de 5 por segundo. */
const PAUSA = 210
const ultimo = new Map<string, number>()
async function turno(base: string) {
  const ahora = Date.now()
  const listo = Math.max(ahora, (ultimo.get(base) ?? 0) + PAUSA)
  ultimo.set(base, listo)
  if (listo > ahora) await new Promise<void>((r) => setTimeout(r, listo - ahora))
}

interface ErrorAirtable { error?: string | { type?: string; message?: string } }
function explicar(estado: number, j: ErrorAirtable | null): string {
  const tipo = typeof j?.error === 'string' ? j.error : j?.error?.type ?? ''
  const msg = typeof j?.error === 'object' ? j?.error?.message ?? '' : ''
  if (estado === 429 || tipo === 'RATE_LIMIT_REACHED') return 'Airtable: llegaste al límite (5 pedidos por segundo por base). Espera 30 segundos. Si es el plan gratis, también puede ser el tope de 1.000 llamadas al mes.'
  if (estado === 401 || tipo === 'AUTHENTICATION_REQUIRED') return 'Airtable no aceptó el token: revisa AIRTABLE_TOKEN en .env (si lo borraste o venció, crea otro en airtable.com/create/tokens).'
  if (estado === 403 || tipo.startsWith('INVALID_PERMISSIONS')) return 'Airtable: el token no tiene permiso para esa base o tabla. En airtable.com/create/tokens, dale data.records:read y data.records:write y agrega tu base en «Access». Revisa también el nombre de la tabla.'
  if (estado === 404 || tipo === 'NOT_FOUND' || tipo === 'TABLE_NOT_FOUND') return 'Airtable: no se encontró la base o la tabla. Revisa AIRTABLE_BASE_ID y el nombre de la tabla (mayúsculas y tildes cuentan).'
  if (estado === 422 || /^INVALID_(VALUE|REQUEST|RECORDS|FILTER)|^UNKNOWN_FIELD_NAME/.test(tipo)) return `Airtable: algún dato no calza con la tabla (¿un campo con otro nombre, o un número donde va texto?): ${msg.slice(0, 200) || tipo || 'sin detalle'}`
  return `Airtable respondió con un problema (${estado}): ${msg.slice(0, 200) || tipo || 'respuesta inesperada'}`
}

async function pedir<T>(env: Env, metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown): Promise<T> {
  const { token, base } = credenciales(env)
  await turno(base)
  const r = await fetch(`${direccion(env)}/v0/${base}/${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorAirtable) | null
  if (!r.ok || !j || j.error) throw new Error(explicar(r.status, j))
  return j
}

const aRegistro = (x: { id?: string; createdTime?: string; fields?: Campos }): Registro => ({ id: String(x.id ?? ''), creado: String(x.createdTime ?? ''), campos: x.fields ?? {} })

export interface OpcionesListar {
  /** Solo los registros de esa vista (nombre o id), en su orden. */
  vista?: string
  /** Fórmula de Airtable para filtrar, por ejemplo "{Estado} = 'Pendiente'". No pongas ahí texto que escribió un cliente. */
  formula?: string
  /** Solo estos campos. */
  campos?: string[]
  orden?: { campo: string; direccion?: 'asc' | 'desc' }[]
  /** Cuántos como máximo en total (por defecto 1.000). Airtable entrega de a 100 y el módulo sigue pidiendo. */
  max?: number
}

/** Lista registros de una tabla (pide página por página hasta `max`). */
export async function listarRegistros(tabla: string, o: OpcionesListar = {}, env: Env = process.env): Promise<Registro[]> {
  const t = tablaRuta(tabla)
  const max = o.max ?? 1000
  if (!Number.isInteger(max) || max < 1 || max > 100_000) throw new Error('Airtable: max va entre 1 y 100.000.')
  if (o.formula !== undefined && (typeof o.formula !== 'string' || o.formula.length > 2000)) throw new Error('Airtable: la fórmula tiene más de 2.000 letras.')
  if (o.campos && (!Array.isArray(o.campos) || o.campos.length > 100 || o.campos.some((c) => typeof c !== 'string' || !c.trim()))) throw new Error('Airtable: campos es una lista de nombres de campos (hasta 100).')
  if (o.orden && (!Array.isArray(o.orden) || o.orden.some((x) => !x?.campo || (x.direccion && !['asc', 'desc'].includes(x.direccion))))) throw new Error("Airtable: orden va como [{ campo: 'Fecha', direccion: 'desc' }].")
  const q = new URLSearchParams({ pageSize: String(Math.min(100, max)), maxRecords: String(max) })
  if (o.vista) q.set('view', o.vista)
  if (o.formula) q.set('filterByFormula', o.formula)
  for (const c of o.campos ?? []) q.append('fields[]', c)
  o.orden?.forEach((x, i) => {
    q.set(`sort[${i}][field]`, x.campo)
    if (x.direccion) q.set(`sort[${i}][direction]`, x.direccion)
  })
  const todos: Registro[] = []
  let offset: string | undefined
  do {
    if (offset) q.set('offset', offset)
    const j = await pedir<{ records?: { id?: string; createdTime?: string; fields?: Campos }[]; offset?: string }>(env, 'GET', `${t}?${q}`)
    todos.push(...(j.records ?? []).map(aRegistro))
    offset = typeof j.offset === 'string' && j.offset ? j.offset : undefined
  } while (offset && todos.length < max)
  return todos.slice(0, max)
}

/**
 * Crea registros (cada uno es un objeto { campo: valor } con los nombres de campos de tu tabla). Los manda de a 10.
 * `convertir: true` le pide a Airtable que convierta texto al tipo del campo (por ejemplo «3» a número o una opción
 * nueva en una lista); por defecto no, para que un error de datos se note.
 */
export async function crearRegistros(tabla: string, filas: Campos[], o: { convertir?: boolean } = {}, env: Env = process.env): Promise<Registro[]> {
  const t = tablaRuta(tabla)
  if (!Array.isArray(filas) || !filas.length || filas.length > 1000) throw new Error('Airtable: manda entre 1 y 1.000 registros por vez.')
  for (const f of filas) {
    if (!f || typeof f !== 'object' || Array.isArray(f) || !Object.keys(f).length) throw new Error('Airtable: cada registro es un objeto { campo: valor } con al menos un campo.')
    if (Object.keys(f).length > 500) throw new Error('Airtable: un registro tiene demasiados campos.')
    // tope propio de Puzel: ningún registro de más de 100 KB
    if (JSON.stringify(f).length > 100_000) throw new Error('Airtable: un registro pesa más de 100 KB.')
  }
  const creados: Registro[] = []
  for (let i = 0; i < filas.length; i += 10) {
    const lote = filas.slice(i, i + 10)
    const j = await pedir<{ records?: { id?: string; createdTime?: string; fields?: Campos }[] }>(env, 'POST', t, { records: lote.map((fields) => ({ fields })), ...(o.convertir ? { typecast: true } : {}) })
    creados.push(...(j.records ?? []).map(aRegistro))
  }
  return creados
}
