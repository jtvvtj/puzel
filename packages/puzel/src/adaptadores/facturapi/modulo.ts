/**
 * Facturas electrónicas CFDI 4.0 del SAT (México) con Facturapi: registrar clientes, emitir, cancelar y descargar el PDF
 * o el XML. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app.
 * Documentación: https://docs.facturapi.io/api/ · https://docs.facturapi.io/docs/getting-started/idempotency
 *
 *   import { crearCliente, emitirFactura, descargarFactura, cancelarFactura } from './conexiones/facturapi.ts'
 *   const c = await crearCliente({ razonSocial: 'Dunder Mifflin', rfc: 'ABC101010111', regimen: '601', cp: '01234', correo: 'pagos@dm.mx' })
 *   const f = await emitirFactura({ cliente: c.id, productos: [{ descripcion: 'Polera', claveProducto: '53101600', precio: 29000 }],
 *     formaPago: '04', referencia: 'pedido-12', llave: 'pedido-12' })   // f.uuid es el folio fiscal
 *   const pdf = await descargarFactura(f.id, 'pdf')   // bytes del PDF (también 'xml' y 'zip')
 *
 * En simple: en México cada venta a quien la pida necesita una factura electrónica (CFDI) que se «timbra» ante el SAT
 * (el que cobra los impuestos). El RFC es el número de impuestos de cada persona o empresa, el «régimen» su tipo de
 * contribuyente (601, 612, 626…) y la «clave de producto» un número del catálogo del SAT para lo que vendes.
 *
 * Claves en .env: FACTURAPI_AMBIENTE («pruebas» o «produccion»; obligatoria: así una llave puesta en el lugar
 * equivocado no emite facturas reales sin querer) y FACTURAPI_LLAVE (la llave secreta de tu organización, en
 * dashboard.facturapi.io → Desarrolladores; la de pruebas empieza con sk_test_). Cada respuesta de Facturapi dice si
 * es de pruebas o real (livemode): si no calza con FACTURAPI_AMBIENTE, se detiene.
 * Pruebas: con la llave de pruebas las facturas no se envían al SAT ni tienen validez fiscal. Para emitir de verdad
 * hay que cargar en Facturapi el certificado (CSD) de tu empresa y contratar un plan; cada factura timbrada se paga
 * (prueba de 14 días; plan API desde 299 pesos al mes más timbres, revisado 2026-12-21). Si te pasas del límite de
 * llamadas responde 429 (no publica el número).
 * Precios: enteros en centavos de peso mexicano, con IVA incluido: $290.00 = 29000 (Facturapi desglosa el 16 % de IVA).
 */

type Env = Record<string, string | undefined>
const API = 'https://www.facturapi.io/v2'
const DONDE = 'dashboard.facturapi.io → Desarrolladores'

export interface ConfigFacturapi { llave: string; url: string; produccion: boolean }
export function configFacturapi(env: Env = process.env): ConfigFacturapi {
  const ambiente = env.FACTURAPI_AMBIENTE?.trim() ?? ''
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Facturapi: falta FACTURAPI_AMBIENTE en .env, o está mal escrito. Va «pruebas» (facturas sin validez) o «produccion» (timbrar ante el SAT), sin tildes.')
  const produccion = ambiente === 'produccion'
  const llave = env.FACTURAPI_LLAVE?.trim()
  if (!llave) throw new Error(`Facturapi: falta FACTURAPI_LLAVE en .env (la llave secreta, en ${DONDE}).`)
  if (!/^sk_[A-Za-z0-9_]{8,}$/.test(llave)) throw new Error(`Facturapi: FACTURAPI_LLAVE no parece una llave secreta de Facturapi (empieza con sk_; está en ${DONDE}).`)
  if (produccion && llave.startsWith('sk_test_')) throw new Error('Facturapi: FACTURAPI_AMBIENTE dice produccion pero la llave es de pruebas (sk_test_). Pon la llave de producción.')
  // antes de llamar: con la llave real y el ambiente en pruebas, la factura se timbraría ante el SAT (y se cobraría)
  if (!produccion && llave.startsWith('sk_live_')) throw new Error('Facturapi: FACTURAPI_AMBIENTE dice pruebas pero FACTURAPI_LLAVE es de producción (sk_live_: timbra de verdad). Para probar usa la llave sk_test_.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.FACTURAPI_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { llave, url, produccion }
}

interface ErrorFacturapi { ok?: boolean; message?: string; status?: number; code?: string; path?: string }
async function pedir(metodo: 'GET' | 'POST' | 'DELETE', ruta: string, cuerpo: unknown, env: Env): Promise<{ r: Response; c: ConfigFacturapi }> {
  const c = configFacturapi(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${c.llave}`, 'accept-language': 'es', ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  return { r, c }
}
function revisarError(r: Response, j: ErrorFacturapi | null) {
  if (r.status === 429 || j?.status === 429) throw new Error('Facturapi: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.status === 401) throw new Error(`Facturapi no aceptó FACTURAPI_LLAVE: revisa que esté completa y vigente (${DONDE}).`)
  if (j?.code === 'idempotency_key_in_use') throw new Error('Facturapi: esa llave ya se usó (o se está usando ahora) para otra factura. No la emitas de nuevo: búscala por tu referencia en el panel o con la misma llave más tarde.')
  if (!r.ok || !j || j.ok === false) throw new Error(`Facturapi respondió con un problema (${j?.status ?? r.status}): ${j?.message ?? 'respuesta inesperada'}${j?.path ? ` [${j.path}]` : ''}`)
}
async function llamar<T>(metodo: 'GET' | 'POST' | 'DELETE', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const { r, c } = await pedir(metodo, ruta, cuerpo, env)
  const j = (await r.json().catch(() => null)) as (T & ErrorFacturapi & { livemode?: boolean }) | null
  revisarError(r, j)
  // la respuesta dice si es de pruebas o real: si no calza con FACTURAPI_AMBIENTE, mejor parar
  if (typeof j!.livemode === 'boolean' && j!.livemode !== c.produccion) throw new Error(j!.livemode ? 'Facturapi: FACTURAPI_LLAVE es de producción (timbra de verdad) pero FACTURAPI_AMBIENTE dice pruebas. Revisa cuál quieres.' : 'Facturapi: FACTURAPI_AMBIENTE dice produccion pero la llave es de pruebas. Pon la llave de producción.')
  return j!
}

const RFC = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/
const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const ID = /^[A-Za-z0-9_-]{6,64}$/
const LLAVE = /^[A-Za-z0-9_.:-]{1,100}$/

export interface NuevoCliente {
  /** Nombre o razón social tal como está ante el SAT, SIN el régimen societario («Dunder Mifflin», no «… S.A. de C.V.»). */
  razonSocial: string
  /** RFC (12 o 13 caracteres, en mayúsculas). */
  rfc: string
  /** Régimen fiscal del cliente, 3 dígitos del catálogo del SAT (601, 612, 626…). */
  regimen: string
  /** Código postal del domicilio fiscal, 5 dígitos. */
  cp: string
  correo?: string
}
export interface Cliente { id: string; razonSocial: string; rfc: string; pruebas: boolean }
interface ClienteFacturapi { id: string; legal_name: string; tax_id: string; livemode?: boolean }

function datosCliente(c: NuevoCliente) {
  if (!c || typeof c.razonSocial !== 'string' || !c.razonSocial.trim() || c.razonSocial.length > 300) throw new Error('Facturapi: falta la razón social del cliente (como está ante el SAT).')
  if (/\bS\.?\s?A\.?\s+DE\s+C\.?\s?V\.?$/i.test(c.razonSocial.trim())) throw new Error('Facturapi: la razón social va SIN el régimen societario (quita «S.A. de C.V.»).')
  const rfc = typeof c.rfc === 'string' ? c.rfc.trim().toUpperCase() : ''
  if (!RFC.test(rfc)) throw new Error('Facturapi: el RFC no tiene la forma correcta (12 o 13 letras y números).')
  if (typeof c.regimen !== 'string' || !/^[0-9]{3}$/.test(c.regimen)) throw new Error('Facturapi: el régimen fiscal va con 3 dígitos del catálogo del SAT (601, 612, 626…).')
  if (typeof c.cp !== 'string' || !/^[0-9]{5}$/.test(c.cp)) throw new Error('Facturapi: el código postal va con 5 dígitos.')
  if (c.correo !== undefined && (typeof c.correo !== 'string' || !CORREO.test(c.correo) || c.correo.length > 254)) throw new Error('Facturapi: el correo del cliente no es válido.')
  return { legal_name: c.razonSocial.trim(), tax_id: rfc, tax_system: c.regimen, address: { zip: c.cp }, ...(c.correo ? { email: c.correo.trim() } : {}) }
}

/** Registra un cliente (Facturapi revisa con el SAT que el RFC, nombre, régimen y código postal calcen). Guarda su id. */
export async function crearCliente(c: NuevoCliente, env: Env = process.env): Promise<Cliente> {
  const datos = datosCliente(c)
  const r = await llamar<ClienteFacturapi>('POST', '/customers', datos, env)
  return { id: r.id, razonSocial: r.legal_name, rfc: r.tax_id, pruebas: !configFacturapi(env).produccion }
}

export interface Producto {
  descripcion: string
  /** Clave de producto o servicio del catálogo del SAT (8 dígitos). */
  claveProducto: string
  /** Precio por unidad en centavos de MXN, CON IVA incluido. Entero. */
  precio: number
  cantidad?: number
  /** Clave de unidad del SAT (por defecto H87 = pieza). */
  claveUnidad?: string
}
export interface NuevaFactura {
  /** El id de un cliente ya registrado, o sus datos. */
  cliente: string | NuevoCliente
  productos: Producto[]
  /** Forma de pago del SAT, 2 dígitos: 01 efectivo, 03 transferencia, 04 tarjeta de crédito, 28 débito, 99 por definir. */
  formaPago: string
  /** PUE = pagado en una sola exhibición (lo normal) · PPD = en parcialidades o diferido. */
  metodoPago?: 'PUE' | 'PPD'
  /** Uso del CFDI (G01, G03, S01…). Si no va, Facturapi usa el del cliente. */
  uso?: string
  /** Tu número de pedido (external_id), para buscarla después. */
  referencia?: string
  /** Misma llave = no se crea otra factura si se reintenta (idempotency_key). Usa el número de pedido. */
  llave?: string
}
export interface Factura {
  id: string
  /** Folio fiscal (lo asigna el SAT al timbrar). */
  uuid: string | null
  /** valid · pending · canceled · draft · failed */
  estado: string
  /** none · pending · accepted · rejected · expired · verifying */
  cancelacion: string
  /** En centavos. */
  total: number
  folio: number | null
  serie: string | null
  /** Dirección para revisar la factura en el portal del SAT. */
  verificarEn: string | null
  referencia: string | null
  /** true = factura de pruebas: no se envió al SAT y no vale. */
  pruebas: boolean
}
interface FacturaFacturapi { id: string; uuid?: string | null; status: string; cancellation_status?: string; total: number; folio_number?: number; series?: string; verification_url?: string; external_id?: string; livemode?: boolean }
const aFactura = (f: FacturaFacturapi, pruebas: boolean): Factura => ({ id: f.id, uuid: f.uuid ?? null, estado: f.status, cancelacion: f.cancellation_status ?? 'none', total: Math.round(Number(f.total) * 100), folio: f.folio_number ?? null, serie: f.series ?? null, verificarEn: f.verification_url ?? null, referencia: f.external_id ?? null, pruebas })

/** Emite (timbra) una factura de ingreso. En pruebas no va al SAT. */
export async function emitirFactura(p: NuevaFactura, env: Env = process.env): Promise<Factura> {
  const cliente = typeof p.cliente === 'string' ? p.cliente : datosCliente(p.cliente)
  if (typeof cliente === 'string' && !ID.test(cliente)) throw new Error('Facturapi: el id del cliente no tiene el formato esperado.')
  if (!Array.isArray(p.productos) || !p.productos.length || p.productos.length > 5000) throw new Error('Facturapi: la factura necesita entre 1 y 5.000 productos.')
  const items = p.productos.map((x) => {
    if (typeof x.descripcion !== 'string' || !x.descripcion.trim() || x.descripcion.length > 1000) throw new Error('Facturapi: cada producto necesita una descripción (hasta 1.000 caracteres).')
    if (typeof x.claveProducto !== 'string' || !/^[0-9]{8}$/.test(x.claveProducto)) throw new Error('Facturapi: la clave de producto va con 8 dígitos del catálogo del SAT (búscala en dashboard.facturapi.io).')
    if (!Number.isSafeInteger(x.precio) || x.precio <= 0) throw new Error('Facturapi: el precio va entero y en centavos de peso mexicano, con IVA ($290.00 = 29000), mayor que cero.')
    if (x.cantidad !== undefined && (typeof x.cantidad !== 'number' || !(x.cantidad > 0) || x.cantidad > 1_000_000)) throw new Error('Facturapi: la cantidad va mayor que cero.')
    if (x.claveUnidad !== undefined && !/^[A-Z0-9]{1,3}$/.test(x.claveUnidad)) throw new Error('Facturapi: la clave de unidad va como en el catálogo del SAT (H87, E48, KGM…).')
    return { quantity: x.cantidad ?? 1, product: { description: x.descripcion.trim(), product_key: x.claveProducto, price: x.precio / 100, tax_included: true, ...(x.claveUnidad ? { unit_key: x.claveUnidad } : {}) } }
  })
  if (typeof p.formaPago !== 'string' || !/^[0-9]{2}$/.test(p.formaPago)) throw new Error('Facturapi: la forma de pago va con 2 dígitos del catálogo del SAT (01 efectivo, 03 transferencia, 04 tarjeta de crédito…).')
  if (p.metodoPago !== undefined && p.metodoPago !== 'PUE' && p.metodoPago !== 'PPD') throw new Error('Facturapi: el método de pago va como PUE o PPD.')
  if (p.metodoPago === 'PPD' && p.formaPago !== '99') throw new Error('Facturapi: con método PPD la forma de pago va 99 (por definir).')
  if (p.uso !== undefined && !/^[A-Z][0-9]{2}$/.test(p.uso)) throw new Error('Facturapi: el uso del CFDI va como G01, G03, S01…')
  if (p.referencia !== undefined && !LLAVE.test(p.referencia)) throw new Error('Facturapi: la referencia va sin espacios y con 1 a 100 caracteres.')
  if (p.llave !== undefined && !LLAVE.test(p.llave)) throw new Error('Facturapi: la llave va sin espacios y con 1 a 100 caracteres.')
  const f = await llamar<FacturaFacturapi>('POST', '/invoices', {
    type: 'I',
    customer: cliente,
    items,
    payment_form: p.formaPago,
    payment_method: p.metodoPago ?? 'PUE',
    ...(p.uso ? { use: p.uso } : {}),
    ...(p.referencia ? { external_id: p.referencia } : {}),
    ...(p.llave ? { idempotency_key: p.llave } : {}),
  }, env)
  return aFactura(f, !configFacturapi(env).produccion)
}

/** Cómo va una factura (por ejemplo, si la cancelación ya fue aceptada). */
export async function consultarFactura(id: string, env: Env = process.env): Promise<Factura> {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error('Facturapi: el id de la factura no tiene el formato esperado.')
  return aFactura(await llamar<FacturaFacturapi>('GET', `/invoices/${id}`, undefined, env), !configFacturapi(env).produccion)
}

/**
 * Pide al SAT cancelar una factura. Motivos: 01 = con errores y hay una que la reemplaza (va `sustituta`), 02 = con
 * errores sin reemplazo, 03 = la operación no se hizo, 04 = operación nominativa en factura global (va `sustituta`).
 * Puede quedar «pendiente» si tu cliente tiene que aceptarla: revisa después con consultarFactura (cancelacion).
 */
export async function cancelarFactura(id: string, motivo: '01' | '02' | '03' | '04', sustituta?: string, env: Env = process.env): Promise<Factura> {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error('Facturapi: el id de la factura no tiene el formato esperado.')
  if (!['01', '02', '03', '04'].includes(motivo)) throw new Error('Facturapi: el motivo de cancelación va como 01, 02, 03 o 04.')
  if ((motivo === '01' || motivo === '04') && !sustituta) throw new Error('Facturapi: con los motivos 01 y 04 hay que decir qué factura la sustituye (su id o su folio fiscal).')
  if (sustituta !== undefined && !/^[A-Za-z0-9-]{6,64}$/.test(sustituta)) throw new Error('Facturapi: la factura sustituta va como su id o su folio fiscal (UUID).')
  const q = new URLSearchParams({ motive: motivo, ...(sustituta ? { substitution: sustituta } : {}) })
  return aFactura(await llamar<FacturaFacturapi>('DELETE', `/invoices/${id}?${q}`, undefined, env), !configFacturapi(env).produccion)
}

/** Descarga la factura: 'pdf', 'xml' o 'zip' (los dos). Devuelve los bytes, para guardarlos o mandarlos al navegador. */
export async function descargarFactura(id: string, formato: 'pdf' | 'xml' | 'zip', env: Env = process.env): Promise<Uint8Array> {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error('Facturapi: el id de la factura no tiene el formato esperado.')
  if (!['pdf', 'xml', 'zip'].includes(formato)) throw new Error('Facturapi: el formato va como pdf, xml o zip.')
  const { r } = await pedir('GET', `/invoices/${id}/${formato}`, undefined, env)
  const bytes = new Uint8Array(await r.arrayBuffer())
  // los errores vienen en JSON ({ ok: false, message, status }); el archivo, en bytes
  if (!r.ok || (r.headers.get('content-type') ?? '').includes('json')) {
    let j: ErrorFacturapi | null = null
    try {
      j = JSON.parse(Buffer.from(bytes).toString('utf8'))
    } catch {}
    revisarError(r, { ...j, ok: false })
  }
  if (!bytes.length || bytes.length > 50_000_000) throw new Error('Facturapi devolvió un archivo vacío o demasiado grande.')
  return bytes
}
