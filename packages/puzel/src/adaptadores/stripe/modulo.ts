/**
 * Cobros con Stripe Checkout (página de pago de Stripe). Lo agregó Puzel desde la Tienda de conexiones.
 * Documentación: https://docs.stripe.com/api/checkout/sessions · https://docs.stripe.com/webhooks · Va en el servidor de tu app.
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ productos: [{ nombre: 'Polera', precio: 1500, cantidad: 2 }], moneda: 'usd',
 *        exitoA: 'https://tu.app/gracias', referencia: 'pedido-12', llave: 'pedido-12' })   → manda a la persona a p.url
 *   2. Stripe avisa a tu servidor (aviso «checkout.session.completed»). En esa ruta, con el cuerpo CRUDO (sin JSON.parse):
 *        const a = verificarAviso(cuerpoCrudo, req.headers['stripe-signature'])   // si la firma no calza, lanza error
 *        if (a.tipo === 'checkout.session.completed') { const r = await consultarPago(a.objetoId); if (r.pagado && primeraVez(r.clave)) entregar() }
 *   3. consultarPago(id) también sirve en la página de «gracias» (Stripe pone ?session_id=… en exitoA), con el mismo
 *      if (r.pagado && primeraVez(r.clave)) entregar(): r.clave es una por pago (sale de lo que respondió Stripe), así
 *      la vuelta y el aviso del mismo pago no entregan dos veces.
 *
 * Montos en la unidad más chica de la moneda y enteros: 1500 = 15,00 USD; en monedas sin decimales (como JPY) 500 = 500.
 * Claves en .env: STRIPE_SECRET_KEY (sk_test_… de tu sandbox, en dashboard.stripe.com/apikeys) y STRIPE_WEBHOOK_SECRET
 * (whsec_…, en Workbench → Webhooks, o el que muestra «stripe listen»). Con claves sk_test_ no se mueve dinero:
 * tarjeta de prueba 4242 4242 4242 4242, cualquier fecha futura y cualquier CVC (https://docs.stripe.com/testing).
 * Para cobrar de verdad: STRIPE_AMBIENTE=produccion y una clave en vivo (Stripe recomienda una restringida rk_live_…).
 * Sin cuota mensual en el modo de prueba; límite del sandbox: 25 llamadas por segundo (revisado 2026-12-21).
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.stripe.com'
const DONDE_CLAVE = 'se saca en dashboard.stripe.com/apikeys'

export interface ConfigStripe { clave: string; url: string; produccion: boolean }
export function configStripe(env: Env = process.env): ConfigStripe {
  const clave = env.STRIPE_SECRET_KEY?.trim()
  if (!clave) throw new Error(`Stripe: falta STRIPE_SECRET_KEY en .env (${DONDE_CLAVE}; usa la de prueba, sk_test_…).`)
  const produccion = env.STRIPE_AMBIENTE?.trim() === 'produccion'
  const enVivo = /^(sk|rk)_live_/.test(clave)
  if (!/^(sk|rk)_(test|live)_\S+$/.test(clave)) throw new Error(`Stripe: STRIPE_SECRET_KEY no parece una clave secreta de Stripe (empieza con sk_test_ o rk_test_; ${DONDE_CLAVE}).`)
  if (enVivo && !produccion) throw new Error('Stripe: pusiste una clave en vivo (cobra de verdad). Para probar usa una sk_test_; para cobrar de verdad agrega STRIPE_AMBIENTE=produccion.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.STRIPE_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { clave, url, produccion }
}

interface ErrorStripe { error?: { type?: string; code?: string; message?: string } }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, datos: URLSearchParams | undefined, llave: string | undefined, env: Env): Promise<T> {
  const c = configStripe(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: {
      authorization: `Bearer ${c.clave}`,
      ...(datos ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      ...(llave ? { 'idempotency-key': llave } : {}),
    },
    ...(datos ? { body: datos.toString() } : {}),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorStripe) | null
  if (r.status === 429) throw new Error('Stripe: hiciste demasiadas llamadas seguidas (en el sandbox, 25 por segundo). Espera unos segundos y prueba de nuevo.')
  if (r.status === 401 || j?.error?.type === 'authentication_error') throw new Error(`Stripe no reconoce la clave de STRIPE_SECRET_KEY (${DONDE_CLAVE}).`)
  if (j?.error?.type === 'idempotency_error') throw new Error('Stripe: esa llave ya se usó con otros datos. Usa una llave nueva para un cobro distinto.')
  if (!r.ok || !j || j.error) throw new Error(`Stripe respondió con un problema (${r.status}): ${j?.error?.message ?? 'respuesta inesperada'}`)
  return j
}

export interface Producto { nombre: string; precio: number; cantidad?: number }
export interface NuevoPago {
  productos: Producto[]
  /** Código de 3 letras en minúsculas (usd, eur, mxn…). Por defecto STRIPE_MONEDA o usd. */
  moneda?: string
  /** A dónde vuelve la persona al pagar. Si no trae {CHECKOUT_SESSION_ID}, se agrega ?session_id=… */
  exitoA: string
  /** A dónde vuelve si se arrepiente (opcional). */
  cancelarA?: string
  /** Tu número de pedido: vuelve en consultarPago y en el aviso (client_reference_id, hasta 200 caracteres). */
  referencia?: string
  /** Correo de la persona, para no pedírselo de nuevo. */
  correo?: string
  /** Misma llave = mismo cobro aunque se reintente (cabecera Idempotency-Key, hasta 255 caracteres, Stripe la guarda 24 horas). */
  llave?: string
}

const URL_OK = /^https?:\/\/[^\s]+$/
/** Crea la página de pago. `url` es a donde mandas a la persona. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ id: string; url: string }> {
  const moneda = (p.moneda ?? env.STRIPE_MONEDA ?? 'usd').trim().toLowerCase()
  if (!/^[a-z]{3}$/.test(moneda)) throw new Error('Stripe: la moneda va con su código de 3 letras (usd, eur, mxn…).')
  if (!Array.isArray(p.productos) || !p.productos.length || p.productos.length > 100) throw new Error('Stripe: el cobro necesita entre 1 y 100 productos.')
  for (const x of p.productos) {
    if (!x.nombre?.trim() || x.nombre.length > 250) throw new Error('Stripe: cada producto necesita nombre (hasta 250 caracteres).')
    if (!Number.isInteger(x.precio) || x.precio <= 0 || x.precio > 999_999_999_999) throw new Error('Stripe: el precio va entero, en la unidad más chica de la moneda (1500 = 15,00 USD) y mayor que cero.')
    if (x.cantidad !== undefined && (!Number.isInteger(x.cantidad) || x.cantidad < 1 || x.cantidad > 999_999)) throw new Error('Stripe: la cantidad va entera y mayor que cero.')
  }
  if (!URL_OK.test(p.exitoA) || p.exitoA.length > 2000) throw new Error('Stripe: la dirección de vuelta (exitoA) tiene que ser http(s).')
  if (p.cancelarA !== undefined && (!URL_OK.test(p.cancelarA) || p.cancelarA.length > 2000)) throw new Error('Stripe: la dirección cancelarA tiene que ser http(s).')
  if (p.referencia !== undefined && (!p.referencia || p.referencia.length > 200)) throw new Error('Stripe: la referencia tiene hasta 200 caracteres.')
  if (p.correo !== undefined && (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(p.correo) || p.correo.length > 800)) throw new Error('Stripe: revisa el correo.')
  if (p.llave !== undefined && (!p.llave || p.llave.length > 255)) throw new Error('Stripe: la llave tiene hasta 255 caracteres.')

  const exito = p.exitoA.includes('{CHECKOUT_SESSION_ID}') ? p.exitoA : `${p.exitoA}${p.exitoA.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`
  const d = new URLSearchParams({ mode: 'payment', success_url: exito })
  if (p.cancelarA) d.set('cancel_url', p.cancelarA)
  if (p.referencia) {
    d.set('client_reference_id', p.referencia)
    d.set('metadata[referencia]', p.referencia)
  }
  if (p.correo) d.set('customer_email', p.correo)
  p.productos.forEach((x, i) => {
    d.set(`line_items[${i}][price_data][currency]`, moneda)
    d.set(`line_items[${i}][price_data][product_data][name]`, x.nombre.trim())
    d.set(`line_items[${i}][price_data][unit_amount]`, String(x.precio))
    d.set(`line_items[${i}][quantity]`, String(x.cantidad ?? 1))
  })
  const r = await llamar<{ id: string; url: string | null }>('POST', '/v1/checkout/sessions', d, p.llave, env)
  if (!r.url) throw new Error('Stripe no devolvió la dirección de la página de pago.')
  return { id: r.id, url: r.url }
}

export interface ResultadoPago {
  id: string
  /** true cuando el dinero está (payment_status distinto de «unpaid», como indica Stripe para entregar el pedido). */
  pagado: boolean
  /** open (sin terminar) · complete (terminado) · expired (venció) */
  estado: string
  /** paid · unpaid · no_payment_required */
  estadoPago: string
  monto: number | null
  moneda: string | null
  referencia: string | null
  correo: string | null
  /** Una por pago (sale de lo que respondió Stripe): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
const idValido = (id: string) => {
  if (typeof id !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]{1,250}$/.test(id)) throw new Error('Stripe: el id del pago no tiene el formato esperado (cs_test_…).')
  return id
}
/** Consulta cómo quedó un pago (en el aviso o al volver la persona). Entrega el pedido solo si `pagado`. */
export async function consultarPago(id: string, env: Env = process.env): Promise<ResultadoPago> {
  const j = await llamar<{ id: string; status: string; payment_status: string; amount_total: number | null; currency: string | null; client_reference_id: string | null; customer_details?: { email?: string | null } | null; customer_email?: string | null }>('GET', `/v1/checkout/sessions/${idValido(id)}`, undefined, undefined, env)
  return {
    id: j.id,
    pagado: j.payment_status !== 'unpaid',
    estado: j.status,
    estadoPago: j.payment_status,
    monto: j.amount_total,
    moneda: j.currency,
    referencia: j.client_reference_id,
    correo: j.customer_details?.email ?? j.customer_email ?? null,
    clave: `stripe:${j.id}`,
  }
}

export interface Aviso {
  /** id del evento (evt_…) */
  id: string
  /** p. ej. checkout.session.completed, checkout.session.async_payment_succeeded */
  tipo: string
  /** id del objeto del evento (cs_… en los de Checkout) */
  objetoId: string | null
  /** tipo + objeto: sirve para no procesar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPago. */
  clave: string
  evento: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de Stripe (cabecera Stripe-Signature, esquema v1: HMAC-SHA256 de «t.cuerpo» con
 * STRIPE_WEBHOOK_SECRET) y que no sea viejo (5 minutos por defecto, como las librerías de Stripe). `crudo` es el cuerpo
 * tal cual llegó: si tu servidor ya lo convirtió a JSON, la firma no calza. Si algo falla, lanza un error: responde 400.
 */
export function verificarAviso(crudo: string | Uint8Array, firma: string | string[] | undefined | null, o: { toleranciaSegundos?: number; ahora?: number } = {}, env: Env = process.env): Aviso {
  const secreto = env.STRIPE_WEBHOOK_SECRET?.trim()
  if (!secreto) throw new Error('Stripe: falta STRIPE_WEBHOOK_SECRET en .env (whsec_…, en Workbench → Webhooks → Revelar, o el que muestra «stripe listen»).')
  const tolerancia = o.toleranciaSegundos ?? 300
  if (!Number.isFinite(tolerancia) || tolerancia <= 0) throw new Error('Stripe: la tolerancia va en segundos y mayor que cero (0 desactivaría la revisión de la hora).')
  const cabecera = Array.isArray(firma) ? firma.join(',') : firma
  if (!cabecera || cabecera.length > 8192) throw new Error('Stripe: el aviso no trae la cabecera Stripe-Signature.')
  let t: number | null = null
  const v1: string[] = []
  for (const parte of cabecera.split(',')) {
    const i = parte.indexOf('=')
    if (i < 0) continue
    const k = parte.slice(0, i).trim()
    const v = parte.slice(i + 1).trim()
    if (k === 't' && /^\d{1,12}$/.test(v)) t = Number(v)
    else if (k === 'v1' && /^[a-f0-9]{64}$/i.test(v)) v1.push(v.toLowerCase())
    // v0, secret, destination, payload y lo que venga después: se ignoran (no están firmados o no sirven)
  }
  if (t === null || !v1.length) throw new Error('Stripe: la cabecera Stripe-Signature no trae la hora (t) y una firma v1.')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  const esperada = createHmac('sha256', secreto).update(`${t}.`).update(cuerpo).digest()
  const calza = v1.reduce((ok, f) => timingSafeEqual(Buffer.from(f, 'hex'), esperada) || ok, false)
  if (!calza) throw new Error('Stripe: la firma del aviso no calza (revisa STRIPE_WEBHOOK_SECRET y que uses el cuerpo crudo).')
  const ahora = Math.floor((o.ahora ?? Date.now()) / 1000)
  if (Math.abs(ahora - t) > tolerancia) throw new Error('Stripe: el aviso es demasiado viejo (o la hora de tu servidor está mal): se rechaza para que no lo repitan.')
  let evento: unknown
  try {
    evento = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Stripe: el aviso no es JSON.')
  }
  const e = evento as { id?: unknown; type?: unknown; data?: { object?: { id?: unknown } } }
  if (!e || typeof e !== 'object' || Array.isArray(e) || typeof e.id !== 'string' || typeof e.type !== 'string') throw new Error('Stripe: el aviso no tiene la forma de un evento.')
  const objetoId = typeof e.data?.object?.id === 'string' ? e.data.object.id : null
  return { id: e.id, tipo: e.type, objetoId, clave: `${e.type}:${objetoId ?? e.id}`, evento: e as Record<string, unknown> }
}

/**
 * Stripe puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
