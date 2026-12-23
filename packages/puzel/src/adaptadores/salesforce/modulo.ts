/**
 * Salesforce (https://developer.salesforce.com/docs/platform/api-rest/guide/): guardar como «prospecto» (Lead) a quien
 * llena un formulario. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: las claves nunca deben
 * llegar al navegador.
 *
 *   import { guardarProspecto } from './conexiones/salesforce.ts'
 *   // primero guarda el formulario en tu app y después mándalo: si Salesforce no contesta, no se pierde
 *   try { await guardarProspecto({ correo, apellido, nombre, empresa, comentario }) } catch (e) { if (e.reintentar) …más tarde… }
 *
 * Si ya hay un prospecto abierto con ese correo, por defecto solo completa lo que estaba vacío: así nadie cambia los datos
 * de otra persona con solo escribir su correo. Usa { reemplazar: true } si quien escribe ya inició sesión.
 *
 * Claves en .env: SALESFORCE_URL (tu dominio, https://tuempresa.my.salesforce.com), SALESFORCE_CLIENTE_ID y
 * SALESFORCE_CLIENTE_SECRETO. Se sacan de una «External Client App» con el flujo «Client Credentials» activado y un usuario
 * que la ejecuta (en Setup). Ese usuario necesita leer, crear y editar prospectos, y nada más.
 * Planes (revisado 2026-12-23): la cuenta de desarrollador es gratis y trae 15.000 pedidos al día
 * (https://help.salesforce.com/s/articleView?id=000389027&type=1). Enterprise y superiores traen la conexión; en
 * Professional suele pedirse aparte y en Starter: sin confirmar. Pregúntalo antes de contratar.
 */

type Env = Record<string, string | undefined>
const VERSION = 'v65.0'

/** `reintentar: true` = puedes mandar lo mismo más tarde. */
export class ErrorSalesforce extends Error {
  reintentar: boolean
  codigo: string
  constructor(mensaje: string, reintentar = false, codigo = '') {
    super(mensaje)
    this.name = 'ErrorSalesforce'
    this.reintentar = reintentar
    this.codigo = codigo
  }
}

/** Tu dominio de Salesforce. Solo se aceptan los de Salesforce (o este computador, para probar). */
export function direccion(env: Env = process.env) {
  const u = env.SALESFORCE_URL?.trim().replace(/\/+$/, '')
  if (!u) throw new ErrorSalesforce('Salesforce: falta SALESFORCE_URL en .env (tu dominio, por ejemplo https://tuempresa.my.salesforce.com).')
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.my\.salesforce\.com$/i.test(u) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) throw new ErrorSalesforce('Salesforce: SALESFORCE_URL es tu dominio y termina en .my.salesforce.com (está en Setup → My Domain).')
  return u
}

async function mandar(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(15_000) })
  } catch {
    throw new ErrorSalesforce('Salesforce no contestó a tiempo. Intenta más tarde.', true)
  }
}

/** El pase dura un rato: se guarda en memoria y se pide otro si Salesforce dice que venció. */
const pases = new Map<string, string>()
async function pase(env: Env, nuevo = false): Promise<string> {
  const url = direccion(env)
  const id = env.SALESFORCE_CLIENTE_ID?.trim(), secreto = env.SALESFORCE_CLIENTE_SECRETO?.trim()
  if (!id || !secreto) throw new ErrorSalesforce('Salesforce: faltan SALESFORCE_CLIENTE_ID y SALESFORCE_CLIENTE_SECRETO en .env (están en tu External Client App, en Setup).')
  const clave = `${url} ${id} ${secreto}`
  const guardado = pases.get(clave)
  if (guardado && !nuevo) return guardado
  const r = await mandar(`${url}/services/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secreto }).toString(),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; error?: string } | null
  if (r.ok && j?.access_token) {
    pases.set(clave, j.access_token)
    return j.access_token
  }
  if (r.status >= 500 || r.status === 429 || r.ok) throw new ErrorSalesforce('Salesforce no está respondiendo bien. Intenta más tarde.', true)
  throw new ErrorSalesforce(`Salesforce no aceptó las claves (${String(j?.error ?? r.status).slice(0, 60)}). Revisa SALESFORCE_CLIENTE_ID y SALESFORCE_CLIENTE_SECRETO, y que tu External Client App tenga activado «Client Credentials» con un usuario que la ejecuta.`)
}

function explicar(estado: number, codigo: string, mensaje: string): string {
  if (codigo === 'REQUEST_LIMIT_EXCEEDED') return 'Salesforce: tu cuenta llegó al límite de pedidos del día. Vuelve a intentar mañana o pide más a Salesforce.'
  if (codigo === 'API_DISABLED_FOR_ORG' || codigo === 'API_CURRENTLY_DISABLED') return 'Salesforce: tu plan no deja conectar otras apps. Pregúntale a Salesforce por el acceso a la API.'
  if (codigo === 'DUPLICATES_DETECTED') return 'Salesforce: una regla de duplicados de tu cuenta no dejó guardar, porque ya hay alguien parecido.'
  if (codigo === 'REQUIRED_FIELD_MISSING') return `Salesforce: tu cuenta pide otro campo obligatorio. Mándalo en «otros»: ${mensaje}`
  if (estado === 403 || /^INSUFFICIENT_ACCESS|^INVALID_TYPE$|^INVALID_FIELD/.test(codigo)) return `Salesforce: el usuario de la conexión no puede ver o cambiar algo de los prospectos (${codigo || estado}). Dale permiso para leer, crear y editar Leads y sus campos.`
  if (estado === 401) return 'Salesforce no aceptó la sesión. Revisa las claves en .env.'
  if (estado >= 500) return `Salesforce no está respondiendo bien (${estado}). Intenta más tarde.`
  return `Salesforce no aceptó los datos (${codigo || estado}): ${mensaje || 'respuesta inesperada'}`
}

async function pedir<T>(env: Env, metodo: 'GET' | 'POST' | 'PATCH', ruta: string, cuerpo?: unknown): Promise<T> {
  for (let vuelta = 0; ; vuelta++) {
    const token = await pase(env, vuelta > 0)
    const r = await mandar(`${direccion(env)}/services/data/${VERSION}${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${token}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    })
    if (r.status === 204) return undefined as T
    const j = (await r.json().catch(() => null)) as T | { errorCode?: string; message?: string }[] | null
    if (r.ok && j) return j as T
    if (r.status === 401 && vuelta === 0) continue
    const e = Array.isArray(j) ? j[0] : null
    const codigo = String(e?.errorCode ?? '')
    throw new ErrorSalesforce(explicar(r.status, codigo, String(e?.message ?? '').slice(0, 200)), r.ok || r.status >= 500 || codigo === 'REQUEST_LIMIT_EXCEEDED', codigo)
  }
}

/** Lo mismo para un correo se hace de a uno: dos envíos seguidos del mismo formulario no crean dos prospectos. */
const turnos = new Map<string, Promise<unknown>>()
async function deAUno<T>(clave: string, hacer: () => Promise<T>): Promise<T> {
  const antes = turnos.get(clave) ?? Promise.resolve()
  const yo = antes.catch(() => {}).then(hacer)
  turnos.set(clave, yo)
  try {
    return await yo
  } finally {
    if (turnos.get(clave) === yo) turnos.delete(clave)
  }
}

const texto = (v: unknown, que: string, max: number) => {
  if (v === undefined || v === null || v === '') return undefined
  if (typeof v !== 'string' || v.length > max) throw new ErrorSalesforce(`Salesforce: ${que} debe ser texto de hasta ${max} letras.`)
  return v.trim() || undefined
}

export interface Prospecto {
  correo: string
  /** Salesforce lo exige. Si tu formulario pide un solo nombre, mándalo aquí. */
  apellido: string
  nombre?: string
  /** Salesforce la exige: si no la mandas, queda «Sin empresa». */
  empresa?: string
  telefono?: string
  comentario?: string
  /** Otros campos de tu Salesforce, por su nombre de API (por ejemplo { LeadSource: 'Web' } o { Mi_Campo__c: 'x' }). */
  otros?: Record<string, string>
}

/** Crea el prospecto o, si ya hay uno abierto con ese correo, completa lo vacío (con `reemplazar: true`, cambia lo que mandes). */
export async function guardarProspecto(p: Prospecto, o: { reemplazar?: boolean } = {}, env: Env = process.env): Promise<{ id: string; nuevo: boolean }> {
  const correo = String(p?.correo ?? '').trim().toLowerCase()
  if (correo.length > 80 || !/^[^\s@,;<>"\\]+@[^\s@,;<>"\\]+\.[^\s@,;<>"\\]+$/.test(correo)) throw new ErrorSalesforce('Salesforce: el correo no se ve bien (hasta 80 letras).')
  const datos: Record<string, string> = {}
  for (const [campo, v, que, max] of [['LastName', p.apellido, 'el apellido', 80], ['FirstName', p.nombre, 'el nombre', 40], ['Company', p.empresa, 'la empresa', 255], ['Phone', p.telefono, 'el teléfono', 40], ['Description', p.comentario, 'el comentario', 32_000]] as const) {
    const t = texto(v, que, max)
    if (t) datos[campo] = t
  }
  if (!datos.LastName) throw new ErrorSalesforce('Salesforce: el prospecto necesita un apellido.')
  // Salesforce no distingue mayúsculas en los nombres: «lastname» es el mismo campo que LastName
  const usados = new Set(['id', 'email', 'ownerid', 'isconverted', 'lastname', 'firstname', 'company', 'phone', 'description'])
  for (const [campo, v] of Object.entries(p.otros ?? {})) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(campo) || usados.has(campo.toLowerCase())) throw new ErrorSalesforce(`Salesforce: «${campo.slice(0, 40)}» no se puede mandar en «otros».`)
    usados.add(campo.toLowerCase())
    const t = texto(v, `el campo ${campo}`, 5000)
    if (t) datos[campo] = t
  }
  // en las consultas de Salesforce la comilla se escribe con una barra antes
  const q = `SELECT Id, ${Object.keys(datos).join(', ')} FROM Lead WHERE Email = '${correo.replace(/'/g, "\\'")}' AND IsConverted = false ORDER BY CreatedDate LIMIT 1`
  return deAUno(correo, async () => {
    const j = await pedir<{ records?: (Record<string, unknown> & { Id: string })[] }>(env, 'GET', `/query?${new URLSearchParams({ q })}`)
    const ya = j.records?.[0]
    if (!ya) {
      const n = await pedir<{ id?: string }>(env, 'POST', '/sobjects/Lead', { Company: 'Sin empresa', ...datos, Email: correo })
      if (!n?.id) throw new ErrorSalesforce('Salesforce respondió algo inesperado al crear. Revisa si quedó creado.')
      return { id: n.id, nuevo: true }
    }
    if (!/^[A-Za-z0-9]{15,18}$/.test(ya.Id)) throw new ErrorSalesforce('Salesforce respondió algo inesperado.')
    const antes = new Map(Object.entries(ya).map(([k, v]) => [k.toLowerCase(), v]))
    // solo se completa lo que Salesforce dice que está vacío; si no mandó el campo, no se toca
    const vacio = (k: string) => antes.has(k.toLowerCase()) && [null, ''].includes(antes.get(k.toLowerCase()) as string | null)
    const cambia = Object.fromEntries(Object.entries(datos).filter(([k, v]) => (o.reemplazar ? antes.get(k.toLowerCase()) !== v : vacio(k))))
    if (Object.keys(cambia).length) await pedir(env, 'PATCH', `/sobjects/Lead/${ya.Id}`, cambia)
    return { id: ya.Id, nuevo: false }
  })
}
