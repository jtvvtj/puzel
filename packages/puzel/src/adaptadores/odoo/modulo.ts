/**
 * Odoo 19 o más nuevo (https://www.odoo.com/documentation/19.0/developer/reference/external_api.html): guardar clientes,
 * crear pedidos de venta y ver el stock. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la
 * llave nunca debe llegar al navegador.
 *
 *   import { guardarCliente, crearPedido, verStock } from './conexiones/odoo.ts'
 *   const c = await guardarCliente({ correo, nombre, telefono })
 *   const p = await crearPedido({ clienteId: c.id, referencia: 'web-123', lineas: [{ codigo: 'PAN-01', cantidad: 2 }], confirmar: true })
 *   const s = await verStock(['PAN-01'])   // [{ codigo, nombre, enBodega, disponible }]
 *
 * El stock lo maneja Odoo: al confirmar el pedido lo reserva y al entregar lo descuenta. Primero guarda la venta en tu app
 * y después mándala; con la misma `referencia` puedes repetir crearPedido y no se duplica.
 * Si el correo ya existe, guardarCliente solo completa lo vacío (con { reemplazar: true } cambia lo que mandes).
 *
 * Claves en .env: ODOO_URL (https://tuempresa.odoo.com), ODOO_LLAVE (en Odoo: Mis preferencias → Seguridad de la cuenta →
 * Nueva clave API; conviene un usuario aparte, con permiso solo para ventas e inventario) y ODOO_BASE (solo si tu
 * servidor tiene varias bases). OJO: Odoo no crea llaves de más de 3 meses; anota cuándo renovarla.
 * Planes (revisado 2026-12-23, https://www.odoo.com/pricing): en los planes de Odoo, la conexión con otras apps viene en
 * «Custom», no en «One App Free» ni en «Standard». El Odoo de código abierto que instala uno mismo también la trae.
 */

type Env = Record<string, string | undefined>
type Registro = Record<string, unknown> & { id: number }

/** `reintentar: true` = puedes mandar lo mismo más tarde sin que se duplique. */
export class ErrorOdoo extends Error {
  reintentar: boolean
  estado: number
  constructor(mensaje: string, reintentar = false, estado = 0) {
    super(mensaje)
    this.name = 'ErrorOdoo'
    this.reintentar = reintentar
    this.estado = estado
  }
}

/** La dirección de tu Odoo: siempre https (http solo si corre en este mismo computador). */
export function direccion(env: Env = process.env) {
  const u = env.ODOO_URL?.trim().replace(/\/+$/, '')
  if (!u) throw new ErrorOdoo('Odoo: falta ODOO_URL en .env (la dirección de tu Odoo, por ejemplo https://tuempresa.odoo.com).')
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(u) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) throw new ErrorOdoo('Odoo: ODOO_URL va con https y sin nada después del nombre, por ejemplo https://tuempresa.odoo.com.')
  return u
}

function explicar(estado: number, j: { name?: string; message?: string } | null): string {
  const msg = String(j?.message ?? '').slice(0, 200)
  if (estado === 401) return 'Odoo no aceptó la llave: revisa ODOO_LLAVE en .env. Las llaves de Odoo duran 3 meses como máximo: si venció, crea otra.'
  if (estado === 403) return 'Odoo: el usuario de la llave no tiene permiso para esto. Dale acceso a Ventas, Contactos o Inventario, según lo que uses.'
  if (/MissingError/.test(String(j?.name ?? ''))) return 'Odoo: ese cliente, producto o pedido ya no existe (¿lo borraron en Odoo?). Vuelve a guardarlo e intenta de nuevo.'
  if (estado === 404) return 'Odoo no encontró esa función. Se necesita Odoo 19 o más nuevo, con Ventas (y con Inventario para el stock); si tu servidor tiene varias bases, pon ODOO_BASE.'
  if (estado === 429) return 'Odoo: demasiados pedidos seguidos. Intenta en unos segundos.'
  if (/free_qty|qty_available/.test(msg)) return 'Odoo: para ver el stock instala la app Inventario en tu Odoo.'
  if (estado >= 500) return `Odoo no está respondiendo bien (${estado}). Intenta más tarde.`
  return `Odoo no aceptó los datos (${estado}): ${msg || 'respuesta inesperada'}`
}

async function llamar<T>(env: Env, modelo: string, metodo: string, cuerpo: Record<string, unknown>): Promise<T> {
  const base = direccion(env)
  const k = env.ODOO_LLAVE?.trim()
  if (!k) throw new ErrorOdoo('Odoo: falta ODOO_LLAVE en .env (en Odoo: Mis preferencias → Seguridad de la cuenta → Nueva clave API).')
  if (/\s/.test(k)) throw new ErrorOdoo('Odoo: ODOO_LLAVE tiene espacios; cópiala de nuevo completa.')
  const bd = env.ODOO_BASE?.trim()
  if (bd && !/^[\w.-]{1,100}$/.test(bd)) throw new ErrorOdoo('Odoo: ODOO_BASE es el nombre de la base de datos, sin espacios.')
  let r: Response
  try {
    r = await fetch(`${base}/json/2/${modelo}/${metodo}`, {
      method: 'POST',
      headers: { authorization: `bearer ${k}`, 'content-type': 'application/json; charset=utf-8', ...(bd ? { 'x-odoo-database': bd } : {}) },
      body: JSON.stringify(cuerpo),
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ErrorOdoo('Odoo no contestó a tiempo. Intenta más tarde.', true)
  }
  const j = (await r.json().catch(() => undefined)) as T | { name?: string; message?: string } | undefined
  if (r.ok && j !== undefined) return j as T
  // (el campo «debug» que manda Odoo trae detalles internos: no se muestra)
  throw new ErrorOdoo(r.ok ? 'Odoo respondió algo inesperado. Intenta más tarde.' : explicar(r.status, (j ?? null) as { message?: string } | null), r.ok || r.status === 429 || r.status >= 500, r.status)
}
const buscar = (env: Env, modelo: string, domain: unknown[], fields: string[], limit: number) => llamar<Registro[]>(env, modelo, 'search_read', { domain, fields, limit, order: 'id' })

/** Lo mismo para una clave se hace de a uno: dos envíos seguidos del mismo formulario no crean dos clientes. */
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
  if (typeof v !== 'string' || v.length > max) throw new ErrorOdoo(`Odoo: ${que} debe ser texto de hasta ${max} letras.`)
  return v.trim() || undefined
}
const esId = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) > 0

export interface Cliente { correo: string; nombre?: string; telefono?: string }

/** Crea el cliente o, si el correo ya existe, completa lo que estaba vacío (con `reemplazar: true`, cambia lo que mandes). */
export async function guardarCliente(c: Cliente, o: { reemplazar?: boolean } = {}, env: Env = process.env): Promise<{ id: number; nuevo: boolean }> {
  const correo = String(c?.correo ?? '').trim().toLowerCase()
  if (correo.length > 254 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(correo)) throw new ErrorOdoo('Odoo: el correo no se ve bien.')
  const nombre = texto(c.nombre, 'el nombre'), telefono = texto(c.telefono, 'el teléfono', 60)
  return deAUno(`cliente:${correo}`, async () => {
    const [ya] = await buscar(env, 'res.partner', [['email_normalized', '=', correo]], ['name', 'phone'], 1)
    if (!ya) {
      const ids = await llamar<number[]>(env, 'res.partner', 'create', { vals_list: [{ name: nombre ?? correo, email: correo, ...(telefono ? { phone: telefono } : {}) }] })
      return { id: primero(ids), nuevo: true }
    }
    const cambia: Record<string, string> = {}
    // Odoo manda false cuando un campo está vacío
    if (nombre && (o.reemplazar ? ya.name !== nombre : !ya.name)) cambia.name = nombre
    if (telefono && (o.reemplazar ? ya.phone !== telefono : !ya.phone)) cambia.phone = telefono
    if (Object.keys(cambia).length) await llamar(env, 'res.partner', 'write', { ids: [ya.id], vals: cambia })
    return { id: ya.id, nuevo: false }
  })
}
function primero(ids: unknown): number {
  const id = Array.isArray(ids) ? ids[0] : ids
  if (!esId(id)) throw new ErrorOdoo('Odoo respondió algo inesperado al crear. Revisa en Odoo si quedó creado.')
  return id
}

export interface Linea {
  /** La «referencia interna» del producto en Odoo. */
  codigo: string
  cantidad: number
  /** Sin precio, Odoo usa el de su lista. Si lo mandas, lo calcula tu servidor: nunca uses el del navegador. */
  precio?: number
}
export interface Pedido {
  clienteId: number
  /** El número de tu venta. Con la misma referencia y cliente no se crea dos veces. */
  referencia: string
  lineas: Linea[]
  /** true = lo confirma (Odoo reserva el stock). Sin esto queda como cotización para revisarla. Úsalo después de cobrar. */
  confirmar?: boolean
}

/** ¿La cotización que ya está tiene justo lo que se pide ahora? (Odoo manda el producto como [id, nombre]) */
function mismasLineas(pide: { product_id: number; product_uom_qty: number; price_unit?: number }[], hay: Registro[]) {
  const quedan = [...hay]
  for (const l of pide) {
    const i = quedan.findIndex((x) => (Array.isArray(x.product_id) ? x.product_id[0] : x.product_id) === l.product_id && Math.abs(Number(x.product_uom_qty) - l.product_uom_qty) < 0.005 && (l.price_unit === undefined || Math.abs(Number(x.price_unit) - l.price_unit) < 0.005))
    if (i < 0) return false
    quedan.splice(i, 1)
  }
  return !quedan.length
}

/**
 * Crea el pedido de venta. Si ya estaba (misma referencia y cliente), devuelve ese; si faltaba confirmarlo, lo confirma.
 * Si la cotización que estaba tiene otros productos, cantidades o precios, avisa con un error y no la toca.
 */
export async function crearPedido(p: Pedido, env: Env = process.env): Promise<{ id: number; numero: string; confirmado: boolean; nuevo: boolean }> {
  if (!esId(p?.clienteId)) throw new ErrorOdoo('Odoo: clienteId es el id que devuelve guardarCliente.')
  const referencia = texto(p.referencia, 'la referencia', 100)
  if (!referencia) throw new ErrorOdoo('Odoo: el pedido necesita una referencia (el número de tu venta).')
  if (!Array.isArray(p.lineas) || !p.lineas.length || p.lineas.length > 200) throw new ErrorOdoo('Odoo: el pedido lleva entre 1 y 200 productos.')
  for (const l of p.lineas) {
    if (!texto(l?.codigo, 'el código del producto', 100)) throw new ErrorOdoo('Odoo: cada producto necesita su código (la referencia interna).')
    if (!Number.isFinite(l.cantidad) || l.cantidad <= 0 || l.cantidad > 1_000_000) throw new ErrorOdoo('Odoo: la cantidad debe ser mayor que cero.')
    if (l.precio !== undefined && (!Number.isFinite(l.precio) || l.precio < 0)) throw new ErrorOdoo('Odoo: el precio debe ser un número, cero o más.')
  }
  const leer = async (domain: unknown[]) => (await buscar(env, 'sale.order', domain, ['name', 'state'], 1))[0]
  return deAUno(`pedido:${p.clienteId}:${referencia}`, async () => {
    let o = await leer([['client_order_ref', '=', referencia], ['partner_id', '=', p.clienteId], ['state', '!=', 'cancel']])
    const nuevo = !o
    let confirmado = o?.state === 'sale' || o?.state === 'done'
    if (!confirmado) {
      const codigos = [...new Set(p.lineas.map((l) => l.codigo.trim()))]
      const productos = await buscar(env, 'product.product', [['default_code', 'in', codigos]], ['default_code'], 1000)
      const ids = new Map<string, number>()
      for (const x of productos) {
        if (ids.has(String(x.default_code))) throw new ErrorOdoo(`Odoo: hay más de un producto con el código «${String(x.default_code)}». Deja uno solo.`)
        ids.set(String(x.default_code), x.id)
      }
      const falta = codigos.filter((c) => !ids.has(c))
      if (falta.length) throw new ErrorOdoo(`Odoo: no hay ningún producto con el código ${falta.slice(0, 5).map((c) => `«${c}»`).join(', ')}.`)
      const lineas = p.lineas.map((l) => ({ product_id: ids.get(l.codigo.trim())!, product_uom_qty: l.cantidad, ...(l.precio === undefined ? {} : { price_unit: l.precio }) }))
      if (o) {
        // ya había una cotización con esa referencia: si no es de lo mismo, nunca se confirma ni se da por buena
        const hay = await buscar(env, 'sale.order.line', [['order_id', '=', o.id], ['display_type', '=', false]], ['product_id', 'product_uom_qty', 'price_unit'], 1000)
        if (!mismasLineas(lineas, hay)) throw new ErrorOdoo(`Odoo: la referencia «${referencia}» ya está en ${String(o.name || 'otro pedido')}, con otros productos, cantidades o precios. Usa otra referencia o corrige esa cotización en Odoo.`)
      } else {
        // [0, 0, {…}] es la forma de Odoo de decir «agrega esta línea»
        const id = primero(await llamar<number[]>(env, 'sale.order', 'create', { vals_list: [{ partner_id: p.clienteId, client_order_ref: referencia, order_line: lineas.map((l) => [0, 0, l]) }] }))
        o = (await leer([['id', '=', id]])) ?? { id, name: '', state: 'draft' }
        confirmado = o.state === 'sale' || o.state === 'done'
      }
    }
    if (!o) throw new ErrorOdoo('Odoo respondió algo inesperado. Intenta más tarde.', true)
    if (p.confirmar && !confirmado) {
      await llamar(env, 'sale.order', 'action_confirm', { ids: [o.id] })
      confirmado = true
    }
    return { id: o.id, numero: String(o.name || ''), confirmado, nuevo }
  })
}

export interface Stock { codigo: string; nombre: string; enBodega: number; disponible: number }
/** Cuánto hay de cada producto: `enBodega` es lo que está; `disponible` descuenta lo ya reservado. Los códigos que no existen no salen. */
export async function verStock(codigos: string[], env: Env = process.env): Promise<Stock[]> {
  if (!Array.isArray(codigos) || !codigos.length || codigos.length > 200 || codigos.some((c) => !texto(c, 'el código del producto', 100))) throw new ErrorOdoo('Odoo: pide entre 1 y 200 códigos de producto.')
  const xs = await buscar(env, 'product.product', [['default_code', 'in', codigos.map((c) => c.trim())]], ['default_code', 'name', 'qty_available', 'free_qty'], 1000)
  return xs.map((x) => ({ codigo: String(x.default_code), nombre: String(x.name ?? ''), enBodega: Number(x.qty_available ?? 0), disponible: Number(x.free_qty ?? 0) }))
}
