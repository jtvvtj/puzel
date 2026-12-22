/**
 * Cobros con Conekta (México): página de pago de Conekta, efectivo en tiendas (OXXO y otras redes), transferencia
 * SPEI y tarjeta. API v2.3.0. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app.
 * Documentación: https://developers.conekta.com/reference/createorder · https://developers.conekta.com/docs/autenticación-webhooks
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ metodo: 'checkout', productos: [{ nombre: 'Polera', precio: 25000, cantidad: 1 }],
 *        cliente: { nombre: 'Ana Pérez', correo: 'ana@correo.mx', telefono: '+5215555555555' }, referencia: 'pedido-12',
 *        exitoA: 'https://tu.app/gracias', falloA: 'https://tu.app/carrito', llave: 'pedido-12' })   → manda a la persona a p.irA
 *      Con metodo 'oxxo' recibes p.efectivo.referencia (para pagar en la tienda) y con 'spei' p.spei.clabe.
 *   2. Conekta avisa a tu webhook (evento order.paid). Ahí, con el cuerpo CRUDO:
 *        const a = verificarAviso(cuerpoCrudo, req.headers['digest'])   // firma RSA de Conekta; si no calza, lanza error
 *        if (a.tipo === 'order.paid') { const r = await consultarPago(a.ordenId, { referencia: 'pedido-12', monto: 25000 }); if (r.aprobado && primeraVez(r.clave)) entregar() }
 *      Responde 200 para que Conekta no reintente. Si cuando la persona vuelve a exitoA también consultas la orden (con el
 *      p.id que guardaste), usa el mismo if: r.clave es una por orden (sale de Conekta) y la vuelta y el aviso del mismo
 *      pago no entregan dos veces.
 *
 * Montos: enteros en centavos de peso mexicano (MXN): $250.00 = 25000.
 * Claves en .env: CONEKTA_AMBIENTE («pruebas» o «produccion»; obligatoria porque las llaves no dicen de qué modo son),
 * CONEKTA_LLAVE_PRIVADA (key_…, en panel.conekta.com → Desarrolladores → API Keys; en Modo Pruebas salen las de
 * prueba) y CONEKTA_LLAVE_WEBHOOK (la llave PÚBLICA que entrega Conekta al crear tu llave de webhook, para revisar la
 * firma de los avisos; no es secreta). En modo de pruebas no se procesan pagos: tarjeta 4242 4242 4242 4242, nombre y
 * CVC al azar, fecha futura (developers.conekta.com, «Tarjetas», revisado 2026-12-21). Conekta cobra comisión por venta.
 */
import { createPublicKey, verify } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.conekta.io'
const VERSION = 'application/vnd.conekta-v2.3.0+json'
const DONDE = 'panel.conekta.com → Desarrolladores → API Keys'

export interface ConfigConekta { llave: string; url: string; produccion: boolean }
export function configConekta(env: Env = process.env): ConfigConekta {
  const ambiente = env.CONEKTA_AMBIENTE?.trim() ?? ''
  // las llaves de prueba y las de producción se ven iguales (key_…): sin ambiente explícito no se sabe cuál es
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Conekta: falta CONEKTA_AMBIENTE en .env, o está mal escrito. Va «pruebas» o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const llave = env.CONEKTA_LLAVE_PRIVADA?.trim()
  if (!llave) throw new Error(`Conekta: falta CONEKTA_LLAVE_PRIVADA en .env (se saca en ${DONDE}${produccion ? '' : ', con Modo Pruebas activado'}).`)
  if (!/^key_[A-Za-z0-9]{6,}$/.test(llave)) throw new Error(`Conekta: CONEKTA_LLAVE_PRIVADA no parece una llave privada de Conekta (empieza con key_; se saca en ${DONDE}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.CONEKTA_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { llave, url, produccion }
}

interface ErrorConekta { object?: string; type?: string; details?: { code?: string; message?: string; debug_message?: string }[] }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, llave?: string): Promise<T & { livemode?: boolean }> {
  const c = configConekta(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${c.llave}`, accept: VERSION, 'accept-language': 'es', ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }), ...(llave ? { 'idempotency-key': llave } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorConekta & { livemode?: boolean }) | null
  if (r.status === 429) throw new Error('Conekta: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar con la misma llave.')
  if (r.status === 401 || j?.type === 'authentication_error') throw new Error(`Conekta no aceptó CONEKTA_LLAVE_PRIVADA: revisa que esté completa y vigente (${DONDE}).`)
  if (!r.ok || !j || j.object === 'error') {
    const d = j?.details?.[0]
    throw new Error(`Conekta respondió con un problema (${r.status}): ${d?.message ?? j?.type ?? 'respuesta inesperada'}${d?.code ? ` [${d.code}]` : ''}`)
  }
  // la respuesta dice de qué modo es la llave: si no calza con CONEKTA_AMBIENTE, mejor parar
  if (typeof j.livemode === 'boolean' && j.livemode !== c.produccion) throw new Error(j.livemode ? 'Conekta: CONEKTA_LLAVE_PRIVADA es de producción (cobra de verdad) pero CONEKTA_AMBIENTE dice pruebas. Revisa cuál quieres.' : 'Conekta: CONEKTA_AMBIENTE dice produccion pero la llave es de prueba. Pon la llave de producción.')
  return j
}

const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/[^\s]+$/.test(u) && u.length <= 1000
const REFERENCIA = /^[A-Za-z0-9_.:-]{1,64}$/

export interface Producto { nombre: string; precio: number; cantidad?: number }
export interface NuevoPago {
  /** checkout = página de pago de Conekta (tarjeta, efectivo y SPEI) · oxxo = referencia para pagar en efectivo · spei = CLABE para transferir · tarjeta = con un token de su tokenizador */
  metodo: 'checkout' | 'oxxo' | 'spei' | 'tarjeta'
  /** Precios en centavos de MXN, enteros. Nombre de 3 a 249 caracteres. */
  productos: Producto[]
  cliente: { nombre: string; correo: string; telefono: string }
  /** Tu número de pedido: vuelve en consultarPago (external_reference). */
  referencia: string
  /** checkout: a dónde vuelve la persona si paga / si falla. */
  exitoA?: string
  falloA?: string
  /** Hasta cuándo se puede pagar (checkout, OXXO y SPEI). */
  venceEn?: Date
  /** tarjeta: el token (tok_…) que entrega el tokenizador de Conekta en el navegador. Nunca mandes el número de la tarjeta a tu servidor. */
  tokenTarjeta?: string
  /** Misma llave = misma orden si se reintenta (cabecera Idempotency-Key). Usa el número de pedido. */
  llave?: string
}
export interface PagoCreado {
  id: string
  /** pending_payment · paid · declined… */
  estado: string
  monto: number
  /** checkout: la página de pago de Conekta. */
  irA?: string
  /** oxxo: la referencia que la persona dicta en la tienda y la imagen del código de barras. */
  efectivo?: { referencia: string; codigoBarras?: string; venceEn?: number }
  /** spei: la CLABE a la que la persona transfiere. */
  spei?: { clabe: string; banco?: string; venceEn?: number }
  /** true = modo de pruebas: nadie pagó de verdad. */
  pruebas: boolean
}
interface OrdenConekta {
  id: string
  payment_status: string
  amount: number
  currency: string
  external_reference?: string | null
  metadata?: Record<string, unknown>
  checkout?: { url?: string }
  charges?: { data?: { status?: string; payment_method?: { type?: string; reference?: string; barcode_url?: string; clabe?: string; receiving_account_number?: string; bank?: string; receiving_account_bank?: string; expires_at?: number } }[] }
}

/** Crea la orden en Conekta y dice qué mostrarle a la persona (página de pago, referencia OXXO o CLABE). */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<PagoCreado> {
  if (!['checkout', 'oxxo', 'spei', 'tarjeta'].includes(p.metodo)) throw new Error('Conekta: el método va como checkout, oxxo, spei o tarjeta.')
  if (!Array.isArray(p.productos) || !p.productos.length || p.productos.length > 100) throw new Error('Conekta: el cobro necesita entre 1 y 100 productos.')
  for (const x of p.productos) {
    if (typeof x.nombre !== 'string' || x.nombre.trim().length < 3 || x.nombre.length > 249) throw new Error('Conekta: cada producto necesita un nombre de 3 a 249 caracteres.')
    if (!Number.isSafeInteger(x.precio) || x.precio <= 0) throw new Error('Conekta: el precio va entero y en centavos de peso mexicano ($250.00 = 25000), mayor que cero.')
    if (x.cantidad !== undefined && (!Number.isInteger(x.cantidad) || x.cantidad < 1 || x.cantidad > 99_999)) throw new Error('Conekta: la cantidad va entera y mayor que cero.')
  }
  const c = p.cliente
  if (!c || !c.nombre?.trim() || c.nombre.length > 249) throw new Error('Conekta: falta el nombre de quien paga.')
  if (!CORREO.test(c.correo ?? '') || c.correo.length > 254) throw new Error('Conekta: el correo de quien paga no es válido.')
  if (!/^\+?[0-9]{10,15}$/.test(c.telefono ?? '')) throw new Error('Conekta: el teléfono va solo con números (10 a 15, con + opcional).')
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('Conekta: la referencia (tu número de pedido) va sin espacios y con 1 a 64 caracteres.')
  if (p.llave !== undefined && !/^[A-Za-z0-9_.:-]{1,100}$/.test(p.llave)) throw new Error('Conekta: la llave va sin espacios y hasta 100 caracteres.')
  const vence = p.venceEn === undefined ? undefined : Math.floor(p.venceEn.getTime() / 1000)
  if (vence !== undefined && (!Number.isFinite(vence) || vence * 1000 <= Date.now() + 5 * 60_000)) throw new Error('Conekta: venceEn tiene que ser una fecha al menos 5 minutos en el futuro.')
  const orden: Record<string, unknown> = {
    currency: 'MXN',
    customer_info: { name: c.nombre.trim(), email: c.correo.trim(), phone: c.telefono },
    line_items: p.productos.map((x) => ({ name: x.nombre.trim(), unit_price: x.precio, quantity: x.cantidad ?? 1 })),
    external_reference: p.referencia,
    metadata: { referencia: p.referencia },
  }
  if (p.metodo === 'checkout') {
    if (!URL_OK(p.exitoA) || !URL_OK(p.falloA)) throw new Error('Conekta: con checkout, exitoA y falloA tienen que ser direcciones http(s) completas.')
    orden.checkout = { type: 'HostedPayment', allowed_payment_methods: ['card', 'cash', 'bank_transfer'], success_url: p.exitoA, failure_url: p.falloA, ...(vence ? { expires_at: vence } : {}) }
  } else if (p.metodo === 'tarjeta') {
    if (typeof p.tokenTarjeta !== 'string' || !/^tok_[A-Za-z0-9_]{4,64}$/.test(p.tokenTarjeta)) throw new Error('Conekta: con tarjeta hace falta el token (tok_…) del tokenizador de Conekta.')
    orden.charges = [{ payment_method: { type: 'card', token_id: p.tokenTarjeta } }]
  } else {
    orden.charges = [{ payment_method: { type: p.metodo === 'oxxo' ? 'cash' : 'spei', ...(vence ? { expires_at: vence } : {}) } }]
  }
  const o = await llamar<OrdenConekta>('POST', '/orders', orden, env, p.llave)
  const pm = o.charges?.data?.[0]?.payment_method
  const r: PagoCreado = { id: o.id, estado: o.payment_status, monto: o.amount, pruebas: !configConekta(env).produccion }
  if (p.metodo === 'checkout') {
    if (!o.checkout?.url) throw new Error('Conekta no devolvió la dirección de la página de pago.')
    r.irA = o.checkout.url
  }
  if (p.metodo === 'oxxo') {
    if (!pm?.reference) throw new Error('Conekta no devolvió la referencia para pagar en efectivo.')
    r.efectivo = { referencia: pm.reference, codigoBarras: pm.barcode_url, venceEn: pm.expires_at }
  }
  if (p.metodo === 'spei') {
    const clabe = pm?.clabe ?? pm?.receiving_account_number
    if (!clabe) throw new Error('Conekta no devolvió la CLABE para transferir.')
    r.spei = { clabe, banco: pm?.bank ?? pm?.receiving_account_bank, venceEn: pm?.expires_at }
  }
  return r
}

export interface ResultadoPago {
  /** true solo si la orden está pagada (payment_status «paid»). */
  aprobado: boolean
  estado: string
  id: string
  /** En centavos. */
  monto: number
  moneda: string
  referencia: string | null
  /** true = modo de pruebas: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por orden (sale de lo que respondió Conekta): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza (otra referencia u otro monto), es un error y no hay que entregar. */
export interface Esperado { referencia?: string; monto?: number }
/** Cómo va una orden (en el aviso o cuando la persona vuelve). Entrega solo si `aprobado`. */
export async function consultarPago(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  if (typeof id !== 'string' || !/^ord_[A-Za-z0-9]{4,64}$/.test(id)) throw new Error('Conekta: el id de la orden no tiene el formato esperado (ord_…).')
  const o = await llamar<OrdenConekta>('GET', `/orders/${id}`, undefined, env)
  const ref = o.external_reference ?? (typeof o.metadata?.referencia === 'string' ? o.metadata.referencia : null)
  const r: ResultadoPago = { aprobado: o.payment_status === 'paid', estado: o.payment_status, id: o.id, monto: Number(o.amount), moneda: o.currency, referencia: ref, pruebas: !configConekta(env).produccion, clave: `conekta:${o.id}` }
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`Conekta: el pago es de otra referencia (${r.referencia}), no de ${esperado.referencia}. No lo marques pagado.`)
  if (esperado.monto !== undefined && (r.monto !== esperado.monto || r.moneda !== 'MXN')) throw new Error(`Conekta: el monto pagado (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto} MXN). No lo marques pagado.`)
  return r
}

export interface Aviso {
  id: string
  /** p. ej. order.paid, order.expired, charge.paid */
  tipo: string
  /** id del objeto del evento */
  objetoId: string | null
  /** la orden (ord_…) a la que se refiere, para consultarPago */
  ordenId: string | null
  /** tipo + objeto: sirve para no procesar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPago. */
  clave: string
  evento: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de Conekta: la cabecera DIGEST es la firma RSA (SHA-256, en base64) del cuerpo crudo,
 * hecha con la llave privada de Conekta; se revisa con tu CONEKTA_LLAVE_WEBHOOK (pública). `crudo` es el cuerpo tal
 * cual llegó. Si algo falla, lanza error: responde 400 y no hagas nada.
 */
export function verificarAviso(crudo: string | Uint8Array, digest: string | string[] | undefined | null, env: Env = process.env): Aviso {
  const { produccion } = configConekta(env)
  const pem = env.CONEKTA_LLAVE_WEBHOOK?.trim().replace(/\\n/g, '\n')
  if (!pem || !pem.includes('BEGIN PUBLIC KEY')) throw new Error('Conekta: falta CONEKTA_LLAVE_WEBHOOK en .env (la llave pública «-----BEGIN PUBLIC KEY-----…» que entrega Conekta al crear tu llave de webhook; puede ir en una línea con \\n).')
  let llave: ReturnType<typeof createPublicKey>
  try {
    llave = createPublicKey(pem)
  } catch {
    throw new Error('Conekta: CONEKTA_LLAVE_WEBHOOK no es una llave pública válida. Cópiala completa, con BEGIN y END.')
  }
  const firma = (Array.isArray(digest) ? digest[0] : digest)?.trim() ?? ''
  if (!firma || firma.length > 2048 || !/^[A-Za-z0-9+/]+={0,2}$/.test(firma)) throw new Error('Conekta: el aviso no trae la cabecera DIGEST con la firma.')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  if (!cuerpo.length || cuerpo.length > 1_000_000) throw new Error('Conekta: el aviso viene vacío o es demasiado grande.')
  if (!verify('sha256', cuerpo, llave, Buffer.from(firma, 'base64'))) throw new Error('Conekta: la firma del aviso no calza (revisa CONEKTA_LLAVE_WEBHOOK y que uses el cuerpo crudo).')
  let e: { id?: unknown; type?: unknown; livemode?: unknown; data?: { object?: { id?: unknown; object?: unknown; order_id?: unknown } } }
  try {
    e = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Conekta: el aviso no es JSON.')
  }
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.type !== 'string') throw new Error('Conekta: el aviso no tiene la forma de un evento.')
  // un aviso del modo de pruebas no vale en tu tienda de verdad (ni al revés)
  if (e.livemode !== produccion) throw new Error(`Conekta: el aviso es del modo ${e.livemode ? 'producción' : 'pruebas'}, no del tuyo. Se ignora.`)
  const o = e.data?.object
  const objetoId = typeof o?.id === 'string' ? o.id : null
  const ordenId = typeof o?.order_id === 'string' ? o.order_id : o?.object === 'order' ? objetoId : null
  return { id: e.id, tipo: e.type, objetoId, ordenId, clave: `${e.type}:${objetoId ?? e.id}`, evento: e as Record<string, unknown> }
}

/**
 * Conekta puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
