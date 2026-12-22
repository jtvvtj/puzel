/**
 * Bsale (Chile): productos, stock y documentos de venta (boletas, facturas, notas de venta) de tu cuenta Bsale. Lo
 * agregó Puzel desde la Tienda de conexiones. Documentación oficial: https://docs.bsale.dev/get-started ·
 * https://docs.bsale.dev/productos-y-servicios · https://docs.bsale.dev/stocks · https://docs.bsale.dev/documentos
 * Va en el servidor de tu app: el token nunca debe llegar al navegador.
 *
 *   import { listarProductos, verStock, crearDocumento } from './conexiones/bsale.ts'
 *   const { productos } = await listarProductos({ nombre: 'polera' })
 *   const s = await verStock({ sku: 'POL-ROJA-M' })                       // s.disponible
 *   const d = await crearDocumento({ tipoDocumento: 1, declararSii: false, detalles: [{ sku: 'POL-ROJA-M', cantidad: 1, precioNeto: 10916 }], idExterno: 'pedido-12' })
 *
 * Claves en .env: BSALE_ACCESS_TOKEN (obligatoria; va en la cabecera access_token). Para probar, crea una cuenta de
 * pruebas gratis en https://account.bsale.dev/users/create (toma un minuto) y usa su token. El token de tu cuenta real
 * se pide a Bsale (ver docs.bsale.dev, «token en producción»). BSALE_SUCURSAL (opcional): id de la sucursal por defecto.
 * Pruebas y cuenta real usan la misma dirección (api.bsale.io): lo que decide es el token.
 * Montos: en pesos chilenos, enteros. Ojo: en los documentos el precio va NETO (sin IVA); Bsale suma el IVA.
 * Límite (revisado 2026-12-21, docs.bsale.dev/FAQ): 3.000 llamadas cada 300 segundos; al pasarse responde 429.
 */
type Env = Record<string, string | undefined>

function base(env: Env) {
  const u = env.BSALE_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.bsale.io'
}

async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const token = env.BSALE_ACCESS_TOKEN?.trim()
  if (!token) throw new Error('Bsale: falta BSALE_ACCESS_TOKEN en .env (para pruebas, crea una cuenta gratis en account.bsale.dev y copia su token).')
  const r = await fetch(`${base(env)}/v1${ruta}`, {
    method: metodo,
    headers: { access_token: token, 'content-type': 'application/json', accept: 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: string }) | null
  if (r.status === 429) throw new Error('Bsale: llegaste al límite de llamadas (3.000 cada 5 minutos). Espera un poco y vuelve a intentar.')
  if (r.status === 402) throw new Error('Bsale: la cuenta está bloqueada por falta de pago. Revísalo con Bsale.')
  // Bsale responde los errores con { error: '…' } (también puede venir con estado 200 en algunos casos)
  const err = j?.error
  if (r.status === 401 || (typeof err === 'string' && /can not be authenticated/i.test(err))) throw new Error('Bsale no reconoce el token: revisa BSALE_ACCESS_TOKEN en .env.')
  if (!r.ok || !j || err) throw new Error(`Bsale respondió con un problema (${r.status}): ${err ?? 'respuesta inesperada'}`)
  return j
}

const qs = (p: Record<string, string | number | undefined>) => {
  const u = new URLSearchParams()
  for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') u.set(k, String(v))
  const t = u.toString()
  return t ? `?${t}` : ''
}
const entero = (n: unknown, nombre: string, min = 0) => {
  if (!Number.isInteger(n) || (n as number) < min) throw new Error(`Bsale: ${nombre} va entero${min > 0 ? ' y mayor que cero' : ''}.`)
  return n as number
}
const paginar = (o: { limite?: number; desde?: number }) => {
  const limit = o.limite ?? 25
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('Bsale: limite va de 1 a 50 (máximo de Bsale).')
  return { limit, offset: entero(o.desde ?? 0, 'desde') }
}

export interface Producto { id: number; nombre: string; descripcion: string; activo: boolean; controlaStock: boolean }
/** Lista productos (de a 50 como máximo). `activo` = state 0 en Bsale. */
export async function listarProductos(o: { nombre?: string; limite?: number; desde?: number } = {}, env: Env = process.env): Promise<{ total: number; productos: Producto[] }> {
  if (o.nombre !== undefined && o.nombre.length > 200) throw new Error('Bsale: el nombre a buscar es muy largo.')
  const j = await llamar<{ count: number; items: { id: number; name: string | null; description: string | null; state: number; stockControl: number }[] }>('GET', `/products.json${qs({ ...paginar(o), name: o.nombre?.trim() })}`, undefined, env)
  return { total: j.count, productos: (j.items ?? []).map((x) => ({ id: x.id, nombre: x.name ?? '', descripcion: x.description ?? '', activo: x.state === 0, controlaStock: x.stockControl === 1 })) }
}

export interface Stock { disponible: number; real: number; reservado: number; porSucursal: { sucursal: number; variante: number; disponible: number; real: number; reservado: number }[] }
/** Stock de una variante por su SKU, código de barras o id (en todas las sucursales, o en una). */
export async function verStock(o: { sku?: string; codigoBarras?: string; variante?: number; sucursal?: number }, env: Env = process.env): Promise<Stock> {
  const n = [o.sku, o.codigoBarras, o.variante].filter((x) => x !== undefined).length
  if (n !== 1) throw new Error('Bsale: pide el stock con uno solo de sku, codigoBarras o variante.')
  for (const v of [o.sku, o.codigoBarras]) if (v !== undefined && !/^[^\s?&#]{1,60}$/.test(v)) throw new Error('Bsale: el SKU o código de barras va sin espacios y con 60 caracteres como máximo.')
  if (o.variante !== undefined) entero(o.variante, 'variante', 1)
  const sucursal = o.sucursal ?? (env.BSALE_SUCURSAL?.trim() ? Number(env.BSALE_SUCURSAL) : undefined)
  if (sucursal !== undefined) entero(sucursal, 'la sucursal (BSALE_SUCURSAL)', 1)
  const j = await llamar<{ items: { quantity: number; quantityReserved: number; quantityAvailable: number; variant: { id: string }; office: { id: string } }[] }>('GET', `/stocks.json${qs({ code: o.sku, barcode: o.codigoBarras, variantid: o.variante, officeid: sucursal, limit: 50 })}`, undefined, env)
  const porSucursal = (j.items ?? []).map((x) => ({ sucursal: Number(x.office?.id), variante: Number(x.variant?.id), disponible: Number(x.quantityAvailable), real: Number(x.quantity), reservado: Number(x.quantityReserved) }))
  const suma = (k: 'disponible' | 'real' | 'reservado') => porSucursal.reduce((a, x) => a + x[k], 0)
  return { disponible: suma('disponible'), real: suma('real'), reservado: suma('reservado'), porSucursal }
}

export interface Detalle {
  /** El producto por SKU (o por `variante`). Si no hay ninguno, va como línea libre con `nombre`. */
  sku?: string
  variante?: number
  /** Para líneas libres (sin producto en Bsale). */
  nombre?: string
  cantidad: number
  /** Precio unitario NETO (sin IVA), en pesos, entero. */
  precioNeto: number
  /** Porcentaje de descuento (0 a 100). */
  descuento?: number
  /** Solo líneas libres: false = exenta de IVA. Por defecto se agrega IVA 19 % (código 14). */
  conIva?: boolean
}
export interface NuevoDocumento {
  /** Id del tipo de documento en tu Bsale (boleta, factura, nota de venta…). Míralo en /v1/document_types.json. O usa codigoSii. */
  tipoDocumento?: number
  /** Código del SII (39 boleta electrónica, 33 factura electrónica…), en vez de tipoDocumento. */
  codigoSii?: number
  /** true = Bsale lo informa al SII (documento tributario de verdad). Decídelo a propósito. */
  declararSii: boolean
  detalles: Detalle[]
  sucursal?: number
  /** Tu número de pedido: si lo mandas otra vez, Bsale devuelve el mismo documento en vez de hacer otro (salesId). */
  idExterno?: string
  /** Cliente (obligatorio en facturas). */
  cliente?: { rut: string; razonSocial?: string; nombre?: string; apellido?: string; giro?: string; direccion?: string; comuna?: string; ciudad?: string; correo?: string; empresa?: boolean }
  /** Que Bsale le mande el documento al correo del cliente. */
  enviarCorreo?: boolean
  /** Despacha y descuenta el stock al tiro (solo productos con stock en la sucursal). */
  despachar?: boolean
}
export interface Documento { id: number; numero: number; total: number; neto: number; iva: number; pdf: string; verEnLinea: string; informadoSii: boolean }
interface DocBsale { id: number; number: number; totalAmount: number; netAmount: number; taxAmount: number; urlPdf: string; urlPublicView: string; informedSii: number }
const documento = (j: DocBsale): Documento => ({ id: j.id, numero: j.number, total: Number(j.totalAmount), neto: Number(j.netAmount), iva: Number(j.taxAmount), pdf: j.urlPdf, verEnLinea: j.urlPublicView, informadoSii: j.informedSii === 1 })

/** Hoy en Chile, como Bsale lo quiere: la fecha a medianoche UTC en segundos (sin zona horaria). */
function hoyChile(): number {
  const [a, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number)
  return Date.UTC(a!, m! - 1, d!) / 1000
}
const RUT = /^\d{1,8}-[\dkK]$/

/** Crea un documento de venta. Con declararSii: true queda informado al SII: úsalo con una cuenta de pruebas primero. */
export async function crearDocumento(d: NuevoDocumento, env: Env = process.env): Promise<Documento> {
  if ((d.tipoDocumento === undefined) === (d.codigoSii === undefined)) throw new Error('Bsale: indica tipoDocumento o codigoSii (uno de los dos).')
  if (d.tipoDocumento !== undefined) entero(d.tipoDocumento, 'tipoDocumento', 1)
  if (d.codigoSii !== undefined) entero(d.codigoSii, 'codigoSii', 1)
  if (typeof d.declararSii !== 'boolean') throw new Error('Bsale: indica declararSii (true o false): con true el documento se informa al SII.')
  if (!Array.isArray(d.detalles) || !d.detalles.length || d.detalles.length > 200) throw new Error('Bsale: el documento necesita entre 1 y 200 líneas.')
  const details = d.detalles.map((x, i) => {
    entero(x.cantidad, `la cantidad de la línea ${i + 1}`, 1)
    entero(x.precioNeto, `el precio neto de la línea ${i + 1} (pesos, sin decimales)`)
    if (x.descuento !== undefined && (typeof x.descuento !== 'number' || x.descuento < 0 || x.descuento > 100)) throw new Error(`Bsale: el descuento de la línea ${i + 1} va de 0 a 100.`)
    const base = { netUnitValue: x.precioNeto, quantity: x.cantidad, ...(x.descuento ? { discount: x.descuento } : {}) }
    if (x.sku !== undefined) {
      if (!/^[^\s?&#]{1,60}$/.test(x.sku)) throw new Error(`Bsale: el SKU de la línea ${i + 1} no es válido.`)
      return { code: x.sku, ...base }
    }
    if (x.variante !== undefined) return { variantId: entero(x.variante, `la variante de la línea ${i + 1}`, 1), ...base }
    if (!x.nombre?.trim() || x.nombre.length > 200) throw new Error(`Bsale: la línea ${i + 1} necesita sku, variante o nombre (200 caracteres como máximo).`)
    // línea libre: hay que mandar el impuesto, o sale exenta (documentación: «Impuestos»)
    return { comment: x.nombre.trim(), ...base, ...(x.conIva === false ? {} : { taxes: [{ code: 14, percentage: 19 }] }) }
  })
  if (d.idExterno !== undefined && (!d.idExterno.trim() || d.idExterno.length > 255)) throw new Error('Bsale: idExterno va con 255 caracteres como máximo.')
  if (d.cliente && !RUT.test(d.cliente.rut ?? '')) throw new Error('Bsale: el RUT del cliente va sin puntos y con guion (12345678-9).')
  if (d.cliente?.correo !== undefined && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(d.cliente.correo)) throw new Error('Bsale: el correo del cliente no es válido.')
  const sucursal = d.sucursal ?? (env.BSALE_SUCURSAL?.trim() ? Number(env.BSALE_SUCURSAL) : undefined)
  if (sucursal !== undefined) entero(sucursal, 'la sucursal (BSALE_SUCURSAL)', 1)
  const hoy = hoyChile()
  const c = d.cliente
  const j = await llamar<DocBsale>('POST', '/documents.json', {
    ...(d.tipoDocumento !== undefined ? { documentTypeId: d.tipoDocumento } : { codeSii: d.codigoSii }),
    ...(sucursal !== undefined ? { officeId: sucursal } : {}),
    emissionDate: hoy,
    expirationDate: hoy,
    declareSii: d.declararSii ? 1 : 0,
    details,
    ...(d.idExterno ? { salesId: d.idExterno } : {}),
    ...(d.despachar ? { dispatch: 1 } : {}),
    ...(d.enviarCorreo ? { sendEmail: 1 } : {}),
    ...(c ? { client: { code: c.rut, ...(c.razonSocial ? { company: c.razonSocial } : {}), ...(c.nombre ? { firstName: c.nombre } : {}), ...(c.apellido ? { lastName: c.apellido } : {}), ...(c.giro ? { activity: c.giro } : {}), ...(c.direccion ? { address: c.direccion } : {}), ...(c.comuna ? { municipality: c.comuna } : {}), ...(c.ciudad ? { city: c.ciudad } : {}), ...(c.correo ? { email: c.correo } : {}), companyOrPerson: c.empresa ? 1 : 0 } } : {}),
  }, env)
  return documento(j)
}

/** Un documento ya hecho, por su id. */
export async function verDocumento(id: number, env: Env = process.env): Promise<Documento> {
  return documento(await llamar<DocBsale>('GET', `/documents/${entero(id, 'el id del documento', 1)}.json`, undefined, env))
}
