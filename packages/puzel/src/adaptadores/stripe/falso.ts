/**
 * Stripe de mentira sobre el arnés, con la forma de las respuestas de la API v1 de Checkout Sessions
 * (https://docs.stripe.com/api/checkout/sessions). Revisa la clave de la cabecera, respeta Idempotency-Key como Stripe
 * (misma llave y mismos datos = misma respuesta; otros datos = idempotency_error) y firma los avisos con el esquema v1.
 * `pagar(id)` hace lo que haría la persona en la página de pago y devuelve el aviso firmado que mandaría Stripe.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Claves de mentira (no son de ninguna cuenta). */
export const CLAVE_FALSA = 'sk_test_falsa-para-pruebas'
export const SECRETO_FALSO = 'whsec_falso-para-pruebas'
const RUTA = '/v1/checkout/sessions'

interface Sesion {
  id: string
  object: 'checkout.session'
  mode: string
  status: 'open' | 'complete' | 'expired'
  payment_status: 'paid' | 'unpaid' | 'no_payment_required'
  amount_total: number
  currency: string
  client_reference_id: string | null
  customer_email: string | null
  customer_details: { email: string | null } | null
  metadata: Record<string, string>
  success_url: string
  url: string | null
  livemode: false
}

/** Firma como Stripe: t=<segundos>,v1=<hex de HMAC-SHA256("t.cuerpo")> (y un v0 de mentira, como en el sandbox). */
export function firmarAviso(crudo: string, secreto = SECRETO_FALSO, t = Math.floor(Date.now() / 1000)) {
  const v1 = createHmac('sha256', secreto).update(`${t}.${crudo}`).digest('hex')
  return `t=${t},v1=${v1},v0=${randomBytes(32).toString('hex')}`
}

export function montarFalso(s: Servicios) {
  const sesiones = new Map<string, Sesion>()
  const llaves = new Map<string, { datos: string; respuesta: Sesion }>()
  const error = (type: string, message: string) => ({ error: { type, message } })
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`

  s.extra[`POST ${RUTA}`] = (cuerpo: unknown) => {
    if (!autorizado()) return error('invalid_request_error', 'Invalid API Key provided')
    const crudo = typeof cuerpo === 'string' ? cuerpo : ''
    const llave = String(s.llamadas.at(-1)?.h['idempotency-key'] ?? '')
    if (llave && llaves.has(llave)) {
      const antes = llaves.get(llave)!
      return antes.datos === crudo ? antes.respuesta : error('idempotency_error', 'Keys for idempotent requests can only be used with the same parameters they were first used with.')
    }
    const d = new URLSearchParams(crudo)
    if (d.get('mode') !== 'payment') return error('invalid_request_error', 'Missing required param: mode.')
    const successUrl = d.get('success_url')
    if (!successUrl) return error('invalid_request_error', 'Missing required param: success_url.')
    let total = 0
    let moneda = ''
    for (let i = 0; d.has(`line_items[${i}][quantity]`); i++) {
      const monto = Number(d.get(`line_items[${i}][price_data][unit_amount]`))
      if (!Number.isInteger(monto) || !d.get(`line_items[${i}][price_data][product_data][name]`)) return error('invalid_request_error', `Invalid line_items[${i}]`)
      total += monto * Number(d.get(`line_items[${i}][quantity]`))
      moneda = d.get(`line_items[${i}][price_data][currency]`) ?? ''
    }
    if (!total) return error('invalid_request_error', 'Missing required param: line_items.')
    const id = `cs_test_${randomBytes(24).toString('hex')}`
    const sesion: Sesion = {
      id,
      object: 'checkout.session',
      mode: 'payment',
      status: 'open',
      payment_status: 'unpaid',
      amount_total: total,
      currency: moneda,
      client_reference_id: d.get('client_reference_id'),
      customer_email: d.get('customer_email'),
      customer_details: null,
      metadata: d.get('metadata[referencia]') ? { referencia: d.get('metadata[referencia]')! } : {},
      success_url: successUrl,
      url: `${s.url}/c/pay/${id}`,
      livemode: false,
    }
    sesiones.set(id, sesion)
    if (llave) llaves.set(llave, { datos: crudo, respuesta: sesion })
    return sesion
  }
  s.extra[`GET ${RUTA}`] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return error('invalid_request_error', 'Invalid API Key provided')
    const id = ruta.slice(RUTA.length + 1).split(/[/?]/)[0] ?? ''
    return sesiones.get(id) ?? error('invalid_request_error', `No such checkout.session: '${id}'`)
  }

  return {
    env: { STRIPE_SECRET_KEY: CLAVE_FALSA, STRIPE_WEBHOOK_SECRET: SECRETO_FALSO, STRIPE_URL: s.url },
    sesiones,
    /** La persona paga en la página de Stripe. Devuelve el aviso que Stripe mandaría a tu servidor, ya firmado. */
    pagar(id: string, correo = 'cliente@correo.cl') {
      const x = sesiones.get(id)
      if (!x || x.status !== 'open') throw new Error('no hay pago abierto con ese id')
      Object.assign(x, { status: 'complete', payment_status: 'paid', url: null, customer_details: { email: correo } })
      const crudo = JSON.stringify({ id: `evt_${randomBytes(12).toString('hex')}`, object: 'event', type: 'checkout.session.completed', livemode: false, data: { object: x } })
      return { crudo, firma: firmarAviso(crudo) }
    },
  }
}
