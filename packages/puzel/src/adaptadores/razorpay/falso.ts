/**
 * Razorpay de mentira sobre el arnés, con la forma de las respuestas de la API v1 (https://razorpay.com/docs/api/orders/create/,
 * https://razorpay.com/docs/api/payments/fetch-with-id/). Revisa la autenticación Basic (key_id:key_secret) y responde
 * los errores con la forma { error: { code, description, … } }. `pagar(ordenId)` hace lo que haría la persona en
 * Checkout: devuelve lo que llega al navegador (con la firma) y el aviso order.paid firmado como Razorpay.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna cuenta). */
export const KEY_ID_FALSA = 'rzp_falsa_0000PRUEBA'
export const SECRETO_FALSO = 'secretoFalsoParaPruebas0000'
export const SECRETO_WEBHOOK_FALSO = 'webhookFalsoParaPruebas'

interface Orden { id: string; entity: 'order'; amount: number; amount_paid: number; amount_due: number; currency: string; receipt: string; status: string; attempts: number; notes: Record<string, string>; created_at: number }
interface Pago { id: string; entity: 'payment'; amount: number; currency: string; status: string; order_id: string; method: string; captured: boolean; email: string; contact: string; notes: Record<string, string>; created_at: number }

const id = (p: string) => `${p}_${randomBytes(10).toString('base64url').replace(/[-_]/g, 'x').slice(0, 14)}`

export function montarFalso(s: Servicios) {
  const ordenes = new Map<string, Orden>()
  const pagos = new Map<string, Pago>()
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (description: string, field: string | null = null) => ({ error: { code: 'BAD_REQUEST_ERROR', description, source: 'business', step: 'payment_initiation', reason: 'input_validation_failed', metadata: {}, field } })
  const revisar = () => (h().authorization === `Basic ${Buffer.from(`${KEY_ID_FALSA}:${SECRETO_FALSO}`).toString('base64')}` ? null : error('Authentication failed'))

  s.extra['POST /v1/orders'] = (c: { amount?: number; currency?: string; receipt?: string; notes?: Record<string, string> }) => {
    const malo = revisar()
    if (malo) return malo
    if (!Number.isInteger(c.amount)) return error('The amount must be an integer.', 'amount')
    if (c.currency === 'INR' && c.amount! < 100) return error('The amount must be at least INR 1.00', 'amount')
    if ((c.receipt ?? '').length > 40) return error('receipt: the length must be no more than 40.', 'receipt')
    const o: Orden = { id: id('order'), entity: 'order', amount: c.amount!, amount_paid: 0, amount_due: c.amount!, currency: c.currency ?? 'INR', receipt: c.receipt ?? '', status: 'created', attempts: 0, notes: c.notes ?? {}, created_at: Math.floor(Date.now() / 1000) }
    ordenes.set(o.id, o)
    return o
  }
  s.extra['GET /v1/orders'] = (_c: unknown, ruta: string) => revisar() ?? ordenes.get(ruta.split(/[/?]/)[3] ?? '') ?? error('The id provided does not exist')
  s.extra['GET /v1/payments'] = (_c: unknown, ruta: string) => revisar() ?? pagos.get(ruta.split(/[/?]/)[3] ?? '') ?? error('The id provided does not exist')

  const firmar = (crudo: string, secreto = SECRETO_WEBHOOK_FALSO) => createHmac('sha256', secreto).update(crudo).digest('hex')
  return {
    env: { RAZORPAY_AMBIENTE: 'pruebas', RAZORPAY_KEY_ID: KEY_ID_FALSA, RAZORPAY_KEY_SECRET: SECRETO_FALSO, RAZORPAY_WEBHOOK_SECRET: SECRETO_WEBHOOK_FALSO, RAZORPAY_URL: s.url },
    ordenes,
    pagos,
    firmar,
    /** La persona paga en Checkout (con monto distinto si se le pasa, para probar). */
    pagar(ordenId: string, o: { monto?: number; estado?: string } = {}) {
      const x = ordenes.get(ordenId)
      if (!x) throw new Error('no hay orden con ese id')
      const p: Pago = { id: id('pay'), entity: 'payment', amount: o.monto ?? x.amount, currency: x.currency, status: o.estado ?? 'captured', order_id: x.id, method: 'upi', captured: (o.estado ?? 'captured') === 'captured', email: 'gaurav.kumar@example.com', contact: '+919876543210', notes: {}, created_at: Math.floor(Date.now() / 1000) }
      pagos.set(p.id, p)
      if (p.captured) Object.assign(x, { status: 'paid', amount_paid: x.amount, amount_due: 0, attempts: x.attempts + 1 })
      const navegador = { razorpay_payment_id: p.id, razorpay_order_id: x.id, razorpay_signature: createHmac('sha256', SECRETO_FALSO).update(`${x.id}|${p.id}`).digest('hex') }
      const crudo = JSON.stringify({ entity: 'event', account_id: 'acc_FalsaPrueba01', event: 'order.paid', contains: ['payment', 'order'], payload: { payment: { entity: p }, order: { entity: x } }, created_at: Math.floor(Date.now() / 1000) })
      return { navegador, aviso: { crudo, firma: firmar(crudo), eventoId: `evt_${randomBytes(8).toString('hex')}` } }
    },
  }
}
