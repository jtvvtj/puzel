/**
 * Cobros con Razorpay (India): UPI, tarjetas, billeteras y banca en línea con Razorpay Checkout. Lo agregó Puzel desde
 * la Tienda de conexiones. Va en el servidor de tu app: el secreto nunca debe llegar al navegador.
 * Documentación: https://razorpay.com/docs/api/orders/create/ ·
 * https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps/ · https://razorpay.com/docs/webhooks/validate-test/
 *
 * Cómo es un cobro:
 *   1. const o = await crearOrden({ monto: 29900, recibo: 'pedido-12' })   // ₹299.00; guarda o.id junto a tu pedido
 *      En el navegador abres Razorpay Checkout con o.id y o.keyId (la key_id no es secreta).
 *   2. Checkout te devuelve razorpay_payment_id, razorpay_order_id y razorpay_signature. En tu servidor:
 *        const r = await confirmarPago({ ordenId: <el o.id que guardaste>, pagoId, firma }, { monto: 29900, recibo: 'pedido-12' })
 *        if (r.aprobado && primeraVez(r.clave)) entregar()
 *   3. Avisos (webhooks), con el cuerpo CRUDO:
 *        const a = verificarAviso(cuerpoCrudo, req.headers['x-razorpay-signature'], req.headers['x-razorpay-event-id'])
 *        if (a.tipo === 'order.paid') { const r = await consultarPago(a.pagoId!, { ordenId: <el o.id que guardaste>, monto: 29900 }); if (r.aprobado && primeraVez(r.clave)) entregar() }
 *      Responde 200 para que Razorpay no reintente. r.clave es una por orden: la vuelta del navegador y el aviso del mismo
 *      pago no entregan dos veces (la clave del aviso sale de una cabecera sin firma y no sirve para eso).
 *
 * Montos: enteros en la unidad más chica de la moneda (paise en INR): ₹299.00 = 29900. En INR el mínimo es 100 (₹1.00).
 * Claves en .env: RAZORPAY_AMBIENTE («pruebas» o «produccion»; obligatoria porque la documentación no dice cómo
 * distinguir una key de prueba de una real), RAZORPAY_KEY_ID y RAZORPAY_KEY_SECRET (Dashboard → Account & Settings →
 * API Keys; en Test Mode salen las de prueba, en Live Mode las reales) y RAZORPAY_WEBHOOK_SECRET (el secreto que tú
 * eliges al crear el webhook en Dashboard → Webhooks).
 * Pruebas: en Test Mode no se mueve dinero. Tarjeta Visa 4100 2800 0000 1007 (fecha futura y CVV al azar) o UPI
 * success@razorpay / failure@razorpay (razorpay.com/docs, revisado 2026-12-21). El modo real se activa después de
 * verificar tu cuenta en el Dashboard. Razorpay cobra comisión por venta (monto no revisado).
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.razorpay.com'
const DONDE = 'Dashboard de Razorpay → Account & Settings → API Keys'

export interface ConfigRazorpay { keyId: string; secreto: string; url: string; produccion: boolean }
export function configRazorpay(env: Env = process.env): ConfigRazorpay {
  const ambiente = env.RAZORPAY_AMBIENTE?.trim() ?? ''
  // la documentación no publica cómo se ve una key de prueba frente a una real: sin ambiente explícito no se sabe
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Razorpay: falta RAZORPAY_AMBIENTE en .env, o está mal escrito. Va «pruebas» (Test Mode) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const modo = produccion ? 'Live Mode' : 'Test Mode'
  const keyId = env.RAZORPAY_KEY_ID?.trim()
  const secreto = env.RAZORPAY_KEY_SECRET?.trim()
  if (!keyId) throw new Error(`Razorpay: falta RAZORPAY_KEY_ID en .env (se saca en ${DONDE}, en ${modo}).`)
  if (!/^[A-Za-z0-9_]{8,64}$/.test(keyId)) throw new Error(`Razorpay: RAZORPAY_KEY_ID no tiene la forma de una key_id (letras, números y _; se saca en ${DONDE}).`)
  if (!secreto) throw new Error(`Razorpay: falta RAZORPAY_KEY_SECRET en .env (se muestra una sola vez al generar la key en ${DONDE}, en ${modo}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.RAZORPAY_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { keyId, secreto, url, produccion }
}

interface ErrorRazorpay { error?: { code?: string; description?: string; field?: string | null; reason?: string } }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configRazorpay(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Basic ${Buffer.from(`${c.keyId}:${c.secreto}`).toString('base64')}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorRazorpay) | null
  if (r.status === 429) throw new Error('Razorpay: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || /authentication failed/i.test(j?.error?.description ?? '')) throw new Error(`Razorpay no aceptó RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET: revisa que sean del mismo modo (Test o Live) que RAZORPAY_AMBIENTE (${DONDE}).`)
  if (!r.ok || !j || j.error) {
    const e = j?.error
    throw new Error(`Razorpay respondió con un problema (${r.status}): ${e?.description ?? 'respuesta inesperada'}${e?.code ? ` [${e.code}${e.field ? `, ${e.field}` : ''}]` : ''}`)
  }
  return j
}

const RECIBO = /^[A-Za-z0-9_.:#/-]{1,40}$/
const ORDEN = /^order_[A-Za-z0-9]{6,40}$/
const PAGO = /^pay_[A-Za-z0-9]{6,40}$/

export interface NuevaOrden {
  /** En la unidad más chica (paise): ₹299.00 = 29900. Entero. En INR, mínimo 100. */
  monto: number
  /** Código ISO de 3 letras. Por defecto INR. */
  moneda?: string
  /** Tu número de pedido (hasta 40 caracteres, sin espacios). Razorpay pide que sea único. */
  recibo: string
  /** Datos tuyos (hasta 15, de hasta 256 caracteres cada uno). */
  notas?: Record<string, string>
}
export interface OrdenCreada {
  id: string
  monto: number
  moneda: string
  recibo: string
  /** created · attempted · paid */
  estado: string
  /** Para abrir Razorpay Checkout en el navegador (no es secreta). */
  keyId: string
  /** true = Test Mode: nadie paga de verdad. */
  pruebas: boolean
}
interface OrdenRazorpay { id: string; entity: string; amount: number; amount_paid?: number; currency: string; receipt?: string | null; status: string; notes?: Record<string, string> | unknown[] }

/** Crea la orden en Razorpay. Guarda su id con tu pedido: sirve para revisar la firma del pago. */
export async function crearOrden(o: NuevaOrden, env: Env = process.env): Promise<OrdenCreada> {
  const moneda = (o.moneda ?? 'INR').toUpperCase()
  if (!/^[A-Z]{3}$/.test(moneda)) throw new Error('Razorpay: la moneda va como código de 3 letras (INR, USD…).')
  if (!Number.isSafeInteger(o.monto) || o.monto <= 0) throw new Error('Razorpay: el monto va entero y en la unidad más chica (paise): ₹299.00 = 29900.')
  if (moneda === 'INR' && o.monto < 100) throw new Error('Razorpay: en INR el monto mínimo es 100 paise (₹1.00).')
  if (typeof o.recibo !== 'string' || !RECIBO.test(o.recibo)) throw new Error('Razorpay: el recibo (tu número de pedido) va sin espacios y con 1 a 40 caracteres.')
  const notas = o.notas ?? {}
  const pares = Object.entries(notas)
  if (pares.length > 15 || pares.some(([k, v]) => typeof v !== 'string' || k.length > 256 || v.length > 256)) throw new Error('Razorpay: las notas son hasta 15, con textos de hasta 256 caracteres.')
  const c = configRazorpay(env)
  const r = await llamar<OrdenRazorpay>('POST', '/v1/orders', { amount: o.monto, currency: moneda, receipt: o.recibo, notes: notas }, env)
  if (!ORDEN.test(r.id ?? '')) throw new Error('Razorpay devolvió una orden sin id.')
  return { id: r.id, monto: r.amount, moneda: r.currency, recibo: r.receipt ?? o.recibo, estado: r.status, keyId: c.keyId, pruebas: !c.produccion }
}

/** Compara dos textos sin delatar por el tiempo cuántas letras calzan (ni el largo). */
function iguales(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}
const hex = (s: unknown) => (typeof s === 'string' ? s.trim().toLowerCase() : '')

export interface ResultadoPago {
  /** true solo si el pago está capturado (status «captured»), es de la orden y por el monto esperados. */
  aprobado: boolean
  /** created · authorized · captured · refunded · failed */
  estado: string
  id: string
  ordenId: string | null
  /** En la unidad más chica (paise). */
  monto: number
  moneda: string
  /** upi · card · netbanking · wallet · emi · paylater */
  metodo: string | null
  /** true = Test Mode: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por orden (sale de lo que respondió Razorpay): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si no calza, es un error y no hay que entregar. */
export interface Esperado { ordenId?: string; monto?: number; moneda?: string; recibo?: string }
interface PagoRazorpay { id: string; entity: string; amount: number; currency: string; status: string; order_id: string | null; method?: string; captured?: boolean }

/** Cómo va un pago (pay_…), revisado con Razorpay. Entrega solo si `aprobado`. */
export async function consultarPago(pagoId: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  if (typeof pagoId !== 'string' || !PAGO.test(pagoId)) throw new Error('Razorpay: el id del pago no tiene el formato esperado (pay_…).')
  const c = configRazorpay(env)
  const p = await llamar<PagoRazorpay>('GET', `/v1/payments/${pagoId}`, undefined, env)
  const r: ResultadoPago = { aprobado: p.status === 'captured', estado: p.status, id: p.id, ordenId: p.order_id ?? null, monto: Number(p.amount), moneda: p.currency, metodo: p.method ?? null, pruebas: !c.produccion, clave: `razorpay:${p.order_id ?? p.id}` }
  if (r.id !== pagoId) throw new Error('Razorpay devolvió otro pago del que se pidió. No lo marques pagado.')
  if (esperado.ordenId !== undefined && r.ordenId !== esperado.ordenId) throw new Error(`Razorpay: el pago es de otra orden (${r.ordenId}), no de ${esperado.ordenId}. No lo marques pagado.`)
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`Razorpay: el monto pagado (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  if (r.moneda !== (esperado.moneda ?? r.moneda).toUpperCase()) throw new Error(`Razorpay: el pago es en ${r.moneda}, no en ${esperado.moneda}. No lo marques pagado.`)
  if (esperado.recibo !== undefined && r.ordenId) {
    const o = await llamar<OrdenRazorpay>('GET', `/v1/orders/${r.ordenId}`, undefined, env)
    if (o.receipt !== esperado.recibo) throw new Error(`Razorpay: la orden es de otro recibo (${o.receipt}), no de ${esperado.recibo}. No lo marques pagado.`)
  }
  return r
}

/**
 * Lo que vuelve de Razorpay Checkout en el navegador. Revisa la firma (HMAC SHA-256 de «ordenId|pagoId» con tu
 * RAZORPAY_KEY_SECRET) y después pregunta a Razorpay cómo quedó el pago. `ordenId` tiene que ser el que guardaste
 * tú al crear la orden, NO el razorpay_order_id que manda el navegador.
 */
export async function confirmarPago(v: { ordenId: string; pagoId: string; firma: string }, esperado: Omit<Esperado, 'ordenId'> = {}, env: Env = process.env): Promise<ResultadoPago> {
  const { secreto } = configRazorpay(env)
  if (typeof v?.ordenId !== 'string' || !ORDEN.test(v.ordenId)) throw new Error('Razorpay: el id de la orden no tiene el formato esperado (order_…). Usa el que guardaste al crearla.')
  if (typeof v.pagoId !== 'string' || !PAGO.test(v.pagoId)) throw new Error('Razorpay: el id del pago no tiene el formato esperado (pay_…).')
  const firma = hex(v.firma)
  if (!/^[a-f0-9]{64}$/.test(firma)) throw new Error('Razorpay: falta la firma del pago (razorpay_signature) o no tiene la forma esperada.')
  const esperada = createHmac('sha256', secreto).update(`${v.ordenId}|${v.pagoId}`).digest('hex')
  if (!iguales(esperada, firma)) throw new Error('Razorpay: la firma del pago no calza (revisa RAZORPAY_KEY_SECRET y que uses el id de orden que guardaste). No lo marques pagado.')
  return consultarPago(v.pagoId, { ...esperado, ordenId: v.ordenId }, env)
}

export interface Aviso {
  /** p. ej. order.paid, payment.captured, payment.failed */
  tipo: string
  /** El pago del aviso (pay_…), si viene. */
  pagoId: string | null
  /** La orden (order_…), si viene. */
  ordenId: string | null
  /** Para no aplicar dos veces el mismo aviso: el x-razorpay-event-id (o tipo + pago si no vino). */
  clave: string
  evento: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de Razorpay: la cabecera X-Razorpay-Signature es el HMAC SHA-256 (en hex) del cuerpo
 * CRUDO con tu RAZORPAY_WEBHOOK_SECRET. No uses el cuerpo ya leído como JSON. Si algo falla, lanza error: responde 400.
 */
export function verificarAviso(crudo: string | Uint8Array, firma: string | string[] | undefined | null, eventoId?: string | string[] | null, env: Env = process.env): Aviso {
  const secreto = env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!secreto) throw new Error('Razorpay: falta RAZORPAY_WEBHOOK_SECRET en .env (el secreto que eliges al crear el webhook en Dashboard → Webhooks).')
  const f = hex(Array.isArray(firma) ? firma[0] : firma)
  if (!/^[a-f0-9]{64}$/.test(f)) throw new Error('Razorpay: el aviso no trae la cabecera X-Razorpay-Signature.')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  if (!cuerpo.length || cuerpo.length > 1_000_000) throw new Error('Razorpay: el aviso viene vacío o es demasiado grande.')
  const esperada = createHmac('sha256', secreto).update(cuerpo).digest('hex')
  if (!iguales(esperada, f)) throw new Error('Razorpay: la firma del aviso no calza (revisa RAZORPAY_WEBHOOK_SECRET y que uses el cuerpo crudo).')
  let e: { entity?: unknown; event?: unknown; payload?: { payment?: { entity?: { id?: unknown; order_id?: unknown } }; order?: { entity?: { id?: unknown } } } }
  try {
    e = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Razorpay: el aviso no es JSON.')
  }
  if (!e || typeof e !== 'object' || e.entity !== 'event' || typeof e.event !== 'string') throw new Error('Razorpay: el aviso no tiene la forma de un evento.')
  const pago = e.payload?.payment?.entity
  const pagoId = typeof pago?.id === 'string' && PAGO.test(pago.id) ? pago.id : null
  const ordenCruda = e.payload?.order?.entity?.id ?? pago?.order_id
  const ordenId = typeof ordenCruda === 'string' && ORDEN.test(ordenCruda) ? ordenCruda : null
  const id = (Array.isArray(eventoId) ? eventoId[0] : eventoId)?.trim()
  const clave = id && /^[A-Za-z0-9_-]{1,100}$/.test(id) ? id : `${e.event}:${pagoId ?? ordenId ?? createHash('sha256').update(cuerpo).digest('hex')}`
  return { tipo: e.event, pagoId, ordenId, clave, evento: e as Record<string, unknown> }
}

/**
 * Razorpay puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
