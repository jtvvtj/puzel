/**
 * HubSpot (https://developers.hubspot.com/docs/api-reference/crm-contacts-v3/guide): guardar en tu CRM a quien llena un
 * formulario y anotar un negocio. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la llave
 * nunca debe llegar al navegador.
 *
 *   import { guardarContacto, crearNegocio } from './conexiones/hubspot.ts'
 *   // primero guarda el formulario en tu app y después mándalo: si HubSpot no contesta, no se pierde
 *   try { const c = await guardarContacto({ correo, nombre, telefono }) } catch (e) { if (e.reintentar) …mándalo más tarde… }
 *   const n = await crearNegocio({ nombre: 'Pedido 123', monto: 25000, contactoId: c.id })   // guarda n.id en tu pedido
 *
 * Si el correo ya existe, por defecto solo completa lo que estaba vacío: así nadie cambia los datos de un cliente tuyo
 * con solo escribir su correo en un formulario público. Usa { reemplazar: true } si quien escribe ya inició sesión.
 *
 * Clave en .env: HUBSPOT_LLAVE, una «llave de servicio» (Service key). En HubSpot: Development → Keys → Service keys →
 * Create service key, con crm.objects.contacts.read, crm.objects.contacts.write, crm.objects.deals.read y
 * crm.objects.deals.write. La crea un superadministrador o alguien con acceso a herramientas para desarrolladores.
 * (Las «apps privadas» antiguas ya no se pueden crear desde el 26 de octubre de 2026; si tienes una, su token sirve.)
 * Límite de las cuentas gratis y Starter (revisado 2026-12-23,
 * https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines): 100 pedidos cada 10 segundos y
 * 250.000 al día por cuenta.
 */

type Env = Record<string, string | undefined>
type Propiedades = Record<string, string | null | undefined>

/** `reintentar: true` = no quedó nada a medias y puedes mandar lo mismo más tarde. */
export class ErrorHubSpot extends Error {
  reintentar: boolean
  estado: number
  constructor(mensaje: string, reintentar = false, estado = 0) {
    super(mensaje)
    this.name = 'ErrorHubSpot'
    this.reintentar = reintentar
    this.estado = estado
  }
}

/** Para probar con un servidor de mentira se acepta HUBSPOT_URL, pero solo en este computador. */
export function direccion(env: Env = process.env) {
  const u = env.HUBSPOT_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.hubapi.com'
}

function llave(env: Env) {
  const k = env.HUBSPOT_LLAVE?.trim()
  if (!k) throw new ErrorHubSpot('HubSpot: falta HUBSPOT_LLAVE en .env (se crea en HubSpot, en Development → Keys → Service keys).')
  if (/\s/.test(k)) throw new ErrorHubSpot('HubSpot: HUBSPOT_LLAVE tiene espacios; cópiala de nuevo completa.')
  return k
}

interface ErrorApi { status?: string; category?: string; message?: string }
function explicar(estado: number, j: ErrorApi | null): string {
  if (estado === 401) return 'HubSpot no aceptó la llave: revisa HUBSPOT_LLAVE en .env (si la cambiaste o venció, copia la nueva).'
  if (estado === 403) return 'HubSpot: a la llave le falta un permiso. Edítala en Development → Keys → Service keys y agrega los de contactos y negocios (crm.objects.contacts y crm.objects.deals, leer y escribir).'
  if (estado === 429) return 'HubSpot: llegaste al límite de pedidos (100 cada 10 segundos en las cuentas gratis). Intenta de nuevo en unos segundos.'
  if (estado === 400) return `HubSpot: algún dato no calza (¿un campo que no existe en tu cuenta, o un valor que no acepta?): ${String(j?.message ?? '').slice(0, 200)}`
  if (estado >= 500 || estado === 423) return `HubSpot no está respondiendo bien (${estado}). Intenta más tarde.`
  return `HubSpot respondió con un problema (${estado}): ${String(j?.message ?? '').slice(0, 200) || 'respuesta inesperada'}`
}

/** `repetible: false` = si se corta a la mitad no se sabe si quedó hecho (crear un negocio): no conviene repetirlo solo. */
async function pedir<T>(env: Env, metodo: 'GET' | 'POST' | 'PATCH', ruta: string, cuerpo?: unknown, repetible = true): Promise<T> {
  const k = llave(env)
  const duda = ' No se sabe si quedó creado: búscalo en HubSpot antes de repetir.'
  let r: Response
  try {
    r = await fetch(`${direccion(env)}${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${k}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
      ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ErrorHubSpot(`HubSpot no contestó a tiempo.${repetible ? ' Intenta más tarde.' : duda}`, repetible)
  }
  const j = (await r.json().catch(() => null)) as (T & ErrorApi) | null
  if (r.ok && j) return j
  const caido = r.status >= 500 || r.ok
  throw new ErrorHubSpot(explicar(r.status, j) + (caido && !repetible ? duda : ''), r.status === 429 || r.status === 423 || (caido && repetible), r.status)
}

/** Lo mismo para un correo se hace de a uno: dos envíos seguidos del mismo formulario no se cruzan. */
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

const texto = (v: unknown, que: string, max = 250) => {
  if (v === undefined || v === null || v === '') return undefined
  if (typeof v !== 'string' || v.length > max) throw new ErrorHubSpot(`HubSpot: ${que} debe ser texto de hasta ${max} letras.`)
  return v.trim() || undefined
}

export interface Contacto {
  correo: string
  nombre?: string
  apellido?: string
  telefono?: string
  empresa?: string
  /** Otros campos de tu HubSpot, por su nombre interno (por ejemplo { city: 'Valparaíso' }). */
  otros?: Record<string, string>
}

/** Crea el contacto o, si el correo ya existe, completa lo que estaba vacío (con `reemplazar: true`, cambia lo que mandes). */
export async function guardarContacto(c: Contacto, o: { reemplazar?: boolean } = {}, env: Env = process.env): Promise<{ id: string; nuevo: boolean }> {
  const correo = String(c?.correo ?? '').trim().toLowerCase()
  if (correo.length > 254 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(correo)) throw new ErrorHubSpot('HubSpot: el correo no se ve bien.')
  const datos: Record<string, string> = {}
  for (const [campo, v, que] of [['firstname', c.nombre, 'el nombre'], ['lastname', c.apellido, 'el apellido'], ['phone', c.telefono, 'el teléfono'], ['company', c.empresa, 'la empresa']] as const) {
    const t = texto(v, que)
    if (t) datos[campo] = t
  }
  for (const [campo, v] of Object.entries(c.otros ?? {})) {
    if (!/^[a-z][a-z0-9_]{0,99}$/.test(campo) || campo === 'email') throw new ErrorHubSpot(`HubSpot: «${campo.slice(0, 40)}» no es un nombre interno de campo (van en minúsculas, como city o mi_campo).`)
    const t = texto(v, `el campo ${campo}`, 5000)
    if (t) datos[campo] = t
  }
  const campos = Object.keys(datos)
  const porCorreo = `/crm/v3/objects/contacts/${encodeURIComponent(correo)}?idProperty=email`
  const buscar = async () => {
    try {
      return await pedir<{ id: string; properties?: Propiedades }>(env, 'GET', `${porCorreo}${campos.length ? `&properties=${campos.join(',')}` : ''}`)
    } catch (e) {
      if (e instanceof ErrorHubSpot && e.estado === 404) return null
      throw e
    }
  }
  return deAUno(correo, async () => {
    let ya = await buscar()
    if (!ya) {
      try {
        const n = await pedir<{ id: string }>(env, 'POST', '/crm/v3/objects/contacts', { properties: { email: correo, ...datos } })
        return { id: String(n.id), nuevo: true }
      } catch (e) {
        // 409: otra parte lo creó justo ahora
        if (!(e instanceof ErrorHubSpot) || e.estado !== 409) throw e
        ya = await buscar()
        if (!ya) throw e
      }
    }
    const antes = ya.properties ?? {}
    const cambia = Object.fromEntries(Object.entries(datos).filter(([k, v]) => (o.reemplazar ? antes[k] !== v : !antes[k])))
    if (Object.keys(cambia).length) await pedir(env, 'PATCH', `/crm/v3/objects/contacts/${encodeURIComponent(String(ya.id))}`, { properties: cambia })
    return { id: String(ya.id), nuevo: false }
  })
}

export interface Embudo { id: string; nombre: string; etapas: { id: string; nombre: string }[] }
/** Los embudos de venta de tu cuenta y sus etapas, en orden. Sus ids son los que pide crearNegocio. */
export async function listarEmbudos(env: Env = process.env): Promise<Embudo[]> {
  interface Orden { id?: string; label?: string; displayOrder?: number }
  const j = await pedir<{ results?: (Orden & { stages?: Orden[] })[] }>(env, 'GET', '/crm/v3/pipelines/deals')
  const enOrden = <T extends Orden>(xs: T[] = []) => [...xs].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
  return enOrden(j.results).map((p) => ({ id: String(p.id), nombre: String(p.label ?? ''), etapas: enOrden(p.stages).map((e) => ({ id: String(e.id), nombre: String(e.label ?? '') })) }))
}

export interface Negocio {
  nombre: string
  /** Lo calcula tu servidor: nunca uses el monto que manda el navegador. */
  monto?: number
  contactoId?: string
  /** Ids de listarEmbudos. Sin ellos va a la primera etapa del primer embudo. */
  embudo?: string
  etapa?: string
}

/** Anota un negocio (una venta posible). HubSpot no evita repetidos: guarda el id que devuelve junto a tu pedido. */
export async function crearNegocio(n: Negocio, env: Env = process.env): Promise<{ id: string }> {
  const nombre = texto(n?.nombre, 'el nombre del negocio')
  if (!nombre) throw new ErrorHubSpot('HubSpot: el negocio necesita un nombre.')
  if (n.monto !== undefined && (!Number.isFinite(n.monto) || n.monto < 0)) throw new ErrorHubSpot('HubSpot: el monto debe ser un número, cero o más.')
  if (n.contactoId !== undefined && !/^\d{1,20}$/.test(n.contactoId)) throw new ErrorHubSpot('HubSpot: contactoId es el id que devuelve guardarContacto.')
  let { embudo, etapa } = n
  if (!etapa) {
    const todos = await listarEmbudos(env)
    const e = embudo ? todos.find((x) => x.id === embudo) : todos[0]
    if (!e?.etapas[0]) throw new ErrorHubSpot('HubSpot: no encontré ese embudo o no tiene etapas. Míralos con listarEmbudos().')
    embudo = e.id
    etapa = e.etapas[0].id
  }
  const r = await pedir<{ id: string }>(env, 'POST', '/crm/v3/objects/deals', {
    properties: { dealname: nombre, dealstage: etapa, ...(embudo ? { pipeline: embudo } : {}), ...(n.monto === undefined ? {} : { amount: String(n.monto) }) },
    // 3 = «negocio a contacto» en la tabla de HubSpot
    ...(n.contactoId ? { associations: [{ to: { id: n.contactoId }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 3 }] }] } : {}),
  }, false)
  return { id: String(r.id) }
}
