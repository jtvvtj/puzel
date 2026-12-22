/**
 * Cobros con PayPal, API de Orders v2 (pedido → la persona aprueba en PayPal → tu servidor captura). Lo agregó Puzel
 * desde la Tienda de conexiones. Va en el servidor de tu app: el secreto nunca debe llegar al navegador.
 * Documentación: https://developer.paypal.com/docs/api/orders/v2/ · https://developer.paypal.com/api/rest/webhooks/rest/
 *
 * Cómo es un cobro:
 *   1. const p = await crearPedido({ monto: 1500, moneda: 'USD', referencia: 'pedido-12', volverA: 'https://tu.app/paypal/vuelta',
 *        cancelarA: 'https://tu.app/carrito', llave: 'pedido-12' })   → manda a la persona a p.irA
 *   2. PayPal la devuelve a `volverA` con ?token=<id del pedido>. Ahí: const r = await capturarPago(token, { referencia: 'pedido-12', monto: 1500, moneda: 'USD' })
 *        if (r.aprobado && primeraVez(r.clave)) entregar()   // capturar dos veces no cobra dos veces: va con la misma PayPal-Request-Id
 *   3. Avisos (webhooks): const a = await verificarAviso(cuerpoCrudo, req.headers) (PayPal confirma la firma) y
 *        if (a.pedidoId) { const r = await consultarPedido(a.pedidoId, process.env, { referencia: 'pedido-12', monto: 1500, moneda: 'USD' }); if (r.aprobado && primeraVez(r.clave)) entregar() }
 *      r.clave es una por pedido (sale de lo que respondió PayPal): la vuelta y el aviso del mismo pago no entregan dos veces.
 *
 * Montos: enteros en la unidad más chica de la moneda (1500 = 15,00 USD). En HUF, JPY y TWD, que no usan decimales, 500 = 500.
 * Claves en .env: PAYPAL_AMBIENTE («sandbox» para pruebas o «produccion»; obligatoria porque las credenciales no dicen
 * de qué ambiente son), PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET (developer.paypal.com → Apps & Credentials, en la
 * pestaña Sandbox o Live) y PAYPAL_WEBHOOK_ID (el id del webhook que creas en esa misma app, para revisar los avisos).
 * Pruebas: el sandbox no mueve dinero; se paga con las cuentas personales de prueba que crea developer.paypal.com
 * (Testing Tools → Sandbox Accounts). PayPal cobra comisión solo por ventas reales (revisado 2026-12-21).
 */
import { createHash } from 'node:crypto'

type Env = Record<string, string | undefined>

const SANDBOX = 'https://api-m.sandbox.paypal.com'
const PRODUCCION = 'https://api-m.paypal.com'
const DONDE = 'developer.paypal.com → Apps & Credentials'
/** Monedas de PayPal (https://developer.paypal.com/api/rest/reference/currency-codes/) y cuántos decimales usan. */
const MONEDAS: Record<string, 0 | 2> = { AUD: 2, BRL: 2, CAD: 2, CNY: 2, CZK: 2, DKK: 2, EUR: 2, HKD: 2, HUF: 0, ILS: 2, JPY: 0, MYR: 2, MXN: 2, TWD: 0, NZD: 2, NOK: 2, PHP: 2, PLN: 2, GBP: 2, RUB: 2, SGD: 2, SEK: 2, CHF: 2, THB: 2, USD: 2 }

export interface ConfigPaypal { clienteId: string; secreto: string; url: string; produccion: boolean }
export function configPaypal(env: Env = process.env): ConfigPaypal {
  const ambiente = env.PAYPAL_AMBIENTE?.trim() ?? ''
  // sin ambiente explícito no se puede saber si las credenciales son de verdad: un error es mejor que cobrar en el
  // ambiente equivocado (o dar por pagado algo que se «pagó» en el sandbox)
  if (ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('PayPal: falta PAYPAL_AMBIENTE en .env, o está mal escrito. Va «sandbox» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const clienteId = env.PAYPAL_CLIENT_ID?.trim()
  const secreto = env.PAYPAL_CLIENT_SECRET?.trim()
  const pestaña = produccion ? 'pestaña Live' : 'pestaña Sandbox'
  if (!clienteId) throw new Error(`PayPal: falta PAYPAL_CLIENT_ID en .env (se saca en ${DONDE}, ${pestaña}).`)
  if (!secreto) throw new Error(`PayPal: falta PAYPAL_CLIENT_SECRET en .env (se saca en ${DONDE}, ${pestaña}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.PAYPAL_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { clienteId, secreto, url, produccion }
}

/** El token de acceso dura horas: se guarda en memoria hasta un minuto antes de vencer. */
const tokens = new Map<string, { token: string; vence: number }>()
// el secreto no se guarda: solo su huella, para no reusar un token si cambias las credenciales
const llaveToken = (c: ConfigPaypal) => `${c.url}|${c.clienteId}|${createHash('sha256').update(c.secreto).digest('hex')}`
async function token(c: ConfigPaypal): Promise<string> {
  const k = llaveToken(c)
  const t = tokens.get(k)
  if (t && t.vence > Date.now()) return t.token
  const r = await fetch(`${c.url}/v1/oauth2/token`, {
    method: 'POST',
    headers: { authorization: `Basic ${Buffer.from(`${c.clienteId}:${c.secreto}`).toString('base64')}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string } | null
  if (r.status === 429) throw new Error('PayPal: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.error === 'invalid_client') throw new Error(`PayPal no aceptó PAYPAL_CLIENT_ID y PAYPAL_CLIENT_SECRET: revisa que estén completos y que sean del ambiente de PAYPAL_AMBIENTE (${DONDE}).`)
  if (!r.ok || !j?.access_token) throw new Error(`PayPal no entregó el permiso de acceso (${r.status}): ${j?.error ?? 'respuesta inesperada'}`)
  tokens.set(k, { token: j.access_token, vence: Date.now() + Math.max(0, (Number(j.expires_in) || 0) - 60) * 1000 })
  return j.access_token
}

interface ErrorPaypal { name?: string; message?: string; details?: { issue?: string; description?: string }[]; error?: string }
class ProblemaPaypal extends Error {
  constructor(m: string, readonly problema?: string) {
    super(m)
  }
}
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, llave?: string, crudo?: string): Promise<T> {
  const c = configPaypal(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${await token(c)}`, 'content-type': 'application/json', ...(llave ? { 'paypal-request-id': llave } : {}) },
    ...(crudo !== undefined ? { body: crudo } : cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorPaypal) | null
  if (r.status === 429) throw new Error('PayPal: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar con la misma llave.')
  if (r.status === 401) {
    tokens.delete(llaveToken(c))
    throw new Error('PayPal no aceptó el permiso de acceso (401): revisa PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET y PAYPAL_AMBIENTE.')
  }
  // los errores de PayPal vienen como { name, message, details: [{ issue, description }], debug_id }
  const problema = j?.details?.[0]?.issue
  if (!r.ok || !j || (typeof j.name === 'string' && typeof j.message === 'string')) {
    throw new ProblemaPaypal(`PayPal respondió con un problema (${r.status}): ${problema ?? j?.name ?? 'respuesta inesperada'}${j?.details?.[0]?.description ? ` — ${j.details[0].description}` : j?.message ? ` — ${j.message}` : ''}`, problema)
  }
  return j
}

/** De la unidad más chica (entero) al texto que pide PayPal: 1500 USD → "15.00"; 500 JPY → "500". */
export function aTexto(monto: number, moneda: string): string {
  const dec = MONEDAS[moneda]
  if (dec === undefined) throw new Error(`PayPal: la moneda ${moneda} no está entre las que acepta PayPal (USD, EUR, MXN, BRL…).`)
  if (!Number.isSafeInteger(monto) || monto <= 0) throw new Error('PayPal: el monto va entero, en la unidad más chica de la moneda (1500 = 15,00 USD), y mayor que cero.')
  if (dec === 0) return String(monto)
  return `${Math.floor(monto / 100)}.${String(monto % 100).padStart(2, '0')}`
}
/** Del texto de PayPal a la unidad más chica: "15.00" USD → 1500. Si viene raro, NaN (y no calza con lo esperado). */
export function aEntero(valor: string | undefined, moneda: string | undefined): number {
  const dec = MONEDAS[moneda ?? '']
  const m = /^(\d{1,15})(?:\.(\d{1,2}))?$/.exec(valor ?? '')
  if (dec === undefined || !m) return Number.NaN
  if (dec === 0) return m[2] && Number(m[2]) !== 0 ? Number.NaN : Number(m[1])
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
}

const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/[^\s]+$/.test(u) && u.length <= 2000
const idValido = (id: string) => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{5,64}$/.test(id)) throw new Error('PayPal: el id del pedido no tiene el formato esperado.')
  return id
}

export interface NuevoPedido {
  /** Entero en la unidad más chica de la moneda (1500 = 15,00 USD). */
  monto: number
  /** Código de 3 letras (USD, EUR, MXN…). Por defecto PAYPAL_MONEDA o USD. */
  moneda?: string
  /** Tu número de pedido (custom_id, hasta 255): vuelve en la captura para que sepas qué marcar pagado. */
  referencia: string
  /** Lo que se cobra, como lo verá la persona (hasta 127 caracteres). */
  descripcion?: string
  /** A dónde vuelve la persona después de aprobar (PayPal agrega ?token=<id del pedido>). */
  volverA: string
  /** A dónde vuelve si cancela. */
  cancelarA: string
  /** Misma llave = mismo pedido si se reintenta (cabecera PayPal-Request-Id). Usa el número de pedido. */
  llave?: string
}

/** Crea el pedido. `irA` es la página de PayPal a la que mandas a la persona para que apruebe el pago. */
export async function crearPedido(p: NuevoPedido, env: Env = process.env): Promise<{ id: string; estado: string; irA: string }> {
  const moneda = (p.moneda ?? env.PAYPAL_MONEDA ?? 'USD').trim().toUpperCase()
  const valor = aTexto(p.monto, moneda)
  if (typeof p.referencia !== 'string' || !p.referencia.trim() || p.referencia.length > 255) throw new Error('PayPal: la referencia (tu número de pedido) es obligatoria y tiene hasta 255 caracteres.')
  if (p.descripcion !== undefined && (!p.descripcion.trim() || p.descripcion.length > 127)) throw new Error('PayPal: la descripción tiene hasta 127 caracteres.')
  if (!URL_OK(p.volverA) || !URL_OK(p.cancelarA)) throw new Error('PayPal: volverA y cancelarA tienen que ser direcciones http(s) completas.')
  if (p.llave !== undefined && (!/^[A-Za-z0-9_.:-]{1,100}$/.test(p.llave))) throw new Error('PayPal: la llave va sin espacios (letras, números, guiones) y hasta 100 caracteres.')
  const cuerpo = {
    intent: 'CAPTURE',
    purchase_units: [{ reference_id: 'default', custom_id: p.referencia, ...(p.descripcion ? { description: p.descripcion.trim() } : {}), amount: { currency_code: moneda, value: valor } }],
    payment_source: { paypal: { experience_context: { return_url: p.volverA, cancel_url: p.cancelarA, user_action: 'PAY_NOW' } } },
  }
  const r = await llamar<{ id: string; status: string; links?: { rel: string; href: string }[] }>('POST', '/v2/checkout/orders', cuerpo, env, p.llave)
  const irA = r.links?.find((l) => l.rel === 'payer-action')?.href ?? r.links?.find((l) => l.rel === 'approve')?.href
  if (!r.id || !irA) throw new Error('PayPal no devolvió la dirección para aprobar el pago.')
  return { id: r.id, estado: r.status, irA }
}

export interface ResultadoPago {
  /** true solo si el pedido quedó COMPLETED y la captura también: recién ahí entrega. */
  aprobado: boolean
  /** CREATED · APPROVED · COMPLETED · VOIDED · PAYER_ACTION_REQUIRED */
  estado: string
  /** COMPLETED · PENDING · DECLINED · FAILED · REFUNDED… (o null si aún no se captura) */
  estadoCaptura: string | null
  idPedido: string
  idCaptura: string | null
  /** Entero en la unidad más chica de la moneda (NaN si PayPal mandó algo raro). */
  monto: number
  moneda: string | null
  referencia: string | null
  /** true = sandbox: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por pedido (sale de lo que respondió PayPal): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
interface PedidoPaypal {
  id: string
  status: string
  purchase_units?: { custom_id?: string; amount?: { currency_code?: string; value?: string }; payments?: { captures?: { id?: string; status?: string; custom_id?: string; amount?: { currency_code?: string; value?: string } }[] } }[]
}
/** Lo que esperabas: si lo pasas y no calza (otro pedido, otro monto u otra moneda), es un error y no hay que entregar. */
export interface Esperado { referencia?: string; monto?: number; moneda?: string }
function resultado(j: PedidoPaypal, env: Env, e: Esperado = {}): ResultadoPago {
  const u = j.purchase_units?.[0]
  const cap = u?.payments?.captures?.[0]
  const dinero = cap?.amount ?? u?.amount
  const r: ResultadoPago = {
    aprobado: j.status === 'COMPLETED' && cap?.status === 'COMPLETED',
    estado: j.status,
    estadoCaptura: cap?.status ?? null,
    idPedido: j.id,
    idCaptura: cap?.id ?? null,
    monto: aEntero(dinero?.value, dinero?.currency_code),
    moneda: dinero?.currency_code ?? null,
    referencia: cap?.custom_id ?? u?.custom_id ?? null,
    pruebas: !configPaypal(env).produccion,
    clave: `paypal:${j.id}`,
  }
  if (e.referencia !== undefined && r.referencia !== e.referencia) throw new Error(`PayPal: el pago es de otro pedido (${r.referencia}), no de ${e.referencia}. No lo marques pagado.`)
  if (e.monto !== undefined && r.monto !== e.monto) throw new Error(`PayPal: el monto pagado (${r.monto}) no es el del pedido (${e.monto}). No lo marques pagado.`)
  if (e.moneda !== undefined && r.moneda !== e.moneda.toUpperCase()) throw new Error(`PayPal: el pago es en ${r.moneda}, no en ${e.moneda}. No lo marques pagado.`)
  return r
}

/** Cómo va un pedido (sirve en los avisos y si se cortó la conexión al capturar). */
export const consultarPedido = async (id: string, env: Env = process.env, esperado?: Esperado) => resultado(await llamar<PedidoPaypal>('GET', `/v2/checkout/orders/${idValido(id)}`, undefined, env), env, esperado)

/**
 * Cobra el pedido que la persona aprobó (el `token` que trae al volver). Es seguro repetirlo: va con la misma
 * PayPal-Request-Id y, si ya se capturó, devuelve cómo quedó en vez de cobrar otra vez. Pasa `esperado` con tu pedido.
 */
export async function capturarPago(id: string, esperado?: Esperado, env: Env = process.env): Promise<ResultadoPago> {
  idValido(id)
  try {
    return resultado(await llamar<PedidoPaypal>('POST', `/v2/checkout/orders/${id}/capture`, undefined, env, `captura-${id}`, '{}'), env, esperado)
  } catch (e) {
    if (e instanceof ProblemaPaypal && e.problema === 'ORDER_ALREADY_CAPTURED') return consultarPedido(id, env, esperado)
    if (e instanceof ProblemaPaypal && e.problema === 'ORDER_NOT_APPROVED') throw new Error('PayPal: la persona todavía no aprueba el pago. Mándala a irA de nuevo.')
    if (e instanceof ProblemaPaypal && (e.problema === 'INSTRUMENT_DECLINED' || e.problema === 'PAYER_ACTION_REQUIRED')) throw new Error('PayPal rechazó el medio de pago: la persona tiene que volver a PayPal (irA) y elegir otro.')
    throw e
  }
}

export interface Aviso {
  /** id del evento (WH-…) */
  id: string
  /** p. ej. PAYMENT.CAPTURE.COMPLETED, CHECKOUT.ORDER.APPROVED */
  tipo: string
  /** id del recurso del evento (la captura o el pedido) */
  recursoId: string | null
  /** id del pedido de PayPal del evento (para consultarPedido), o null si el evento no es de un pedido. */
  pedidoId: string | null
  /** tipo + recurso: sirve para no procesar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPedido. */
  clave: string
  evento: Record<string, unknown>
}
const cabecera = (h: Record<string, string | string[] | undefined> | Headers, k: string) => {
  const v = h instanceof Headers ? h.get(k) : (h[k] ?? h[k.toUpperCase()])
  return (Array.isArray(v) ? v[0] : v) ?? ''
}
/**
 * Revisa que el aviso venga de PayPal: le manda a PayPal las cabeceras PAYPAL-* y el evento tal cual llegó
 * (verify-webhook-signature) y solo sigue si responde SUCCESS. `crudo` es el cuerpo sin convertir. Si algo falla,
 * lanza error: responde 400 y no hagas nada. PayPal puede mandar el mismo aviso más de una vez: entrega con
 * consultarPedido(a.pedidoId) y primeraVez(r.clave).
 */
export async function verificarAviso(crudo: string | Uint8Array, cabeceras: Record<string, string | string[] | undefined> | Headers, env: Env = process.env): Promise<Aviso> {
  const webhookId = env.PAYPAL_WEBHOOK_ID?.trim()
  if (!webhookId || !/^[A-Za-z0-9]{1,50}$/.test(webhookId)) throw new Error(`PayPal: falta PAYPAL_WEBHOOK_ID en .env, o está mal copiado (es el id del webhook de tu app, en ${DONDE} → tu app → Webhooks).`)
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('PayPal: el aviso viene vacío o es demasiado grande.')
  let evento: unknown
  try {
    evento = JSON.parse(texto)
  } catch {
    throw new Error('PayPal: el aviso no es JSON.')
  }
  const e = evento as { id?: unknown; event_type?: unknown; resource?: { id?: unknown; supplementary_data?: { related_ids?: { order_id?: unknown } } } }
  if (!e || typeof e !== 'object' || Array.isArray(e) || typeof e.id !== 'string' || typeof e.event_type !== 'string') throw new Error('PayPal: el aviso no tiene la forma de un evento.')
  const datos = {
    auth_algo: cabecera(cabeceras, 'paypal-auth-algo'),
    cert_url: cabecera(cabeceras, 'paypal-cert-url'),
    transmission_id: cabecera(cabeceras, 'paypal-transmission-id'),
    transmission_sig: cabecera(cabeceras, 'paypal-transmission-sig'),
    transmission_time: cabecera(cabeceras, 'paypal-transmission-time'),
    webhook_id: webhookId,
  }
  if (!/^[A-Za-z0-9]{1,100}$/.test(datos.auth_algo) || !datos.cert_url.startsWith('https://') || datos.cert_url.length > 500 || !datos.transmission_id || datos.transmission_id.length > 50 || !datos.transmission_sig || datos.transmission_sig.length > 500 || !datos.transmission_time || datos.transmission_time.length > 100)
    throw new Error('PayPal: al aviso le faltan las cabeceras PAYPAL-TRANSMISSION-* de la firma.')
  // el evento va tal cual llegó (PayPal lo pide así): se pega el texto crudo, ya comprobado como un objeto JSON
  const cuerpo = `${JSON.stringify(datos).slice(0, -1)},"webhook_event":${texto}}`
  const r = await llamar<{ verification_status?: string }>('POST', '/v1/notifications/verify-webhook-signature', undefined, env, undefined, cuerpo)
  if (r.verification_status !== 'SUCCESS') throw new Error('PayPal: la firma del aviso no es válida (PayPal respondió FAILURE). Revisa PAYPAL_WEBHOOK_ID y usa el cuerpo crudo.')
  const recursoId = typeof e.resource?.id === 'string' ? e.resource.id : null
  // capturas: el pedido viene en supplementary_data.related_ids.order_id; eventos CHECKOUT.ORDER.*: el recurso es el pedido
  const relacionado = e.resource?.supplementary_data?.related_ids?.order_id
  const pedidoId = typeof relacionado === 'string' ? relacionado : e.event_type.startsWith('CHECKOUT.ORDER.') ? recursoId : null
  return { id: e.id, tipo: e.event_type, recursoId, pedidoId, clave: `${e.event_type}:${recursoId ?? e.id}`, evento: e as Record<string, unknown> }
}

/**
 * PayPal puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
