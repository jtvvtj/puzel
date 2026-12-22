/**
 * Fintoc de mentira sobre el arnés, con la forma de las respuestas de la API v2 (Checkout Sessions) y de los avisos
 * firmados (https://docs.fintoc.com/guides/resources/webhooks-walkthrough/webhooks-validating.md). Revisa la llave de la
 * cabecera Authorization. `pagar(idSesion, estado)` hace lo que haría la persona en la página de pago y devuelve el
 * aviso que mandaría Fintoc, ya firmado.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Llaves de mentira con el prefijo de prueba (no son de ninguna cuenta). */
export const LLAVES_FALSAS = {
  FINTOC_AMBIENTE: 'sandbox',
  FINTOC_SECRET_KEY: 'sk_test_falsa-para-pruebas',
  FINTOC_WEBHOOK_SECRET: 'secreto-de-webhook-falso',
}

interface Sesion {
  id: string
  object: 'checkout_session'
  mode: 'test' | 'live'
  status: string
  flow: 'payment'
  amount: number
  currency: string
  success_url: string
  cancel_url: string
  redirect_url: string
  metadata: Record<string, unknown>
  customer_email: string | null
  expires_at: string
  payment_resource: { payment_intent: Record<string, unknown> } | null
}

/** Firma un aviso como Fintoc: HMAC-SHA256 en hexadecimal de «t.cuerpo». */
export function firmarAviso(crudo: string, t: number, secreto = LLAVES_FALSAS.FINTOC_WEBHOOK_SECRET) {
  return `t=${t},v1=${createHmac('sha256', secreto).update(`${t}.${crudo}`).digest('hex')}`
}

export function montarFalso(s: Servicios) {
  const sesiones = new Map<string, Sesion>()
  const porLlave = new Map<string, { firma: string; respuesta: unknown }>()
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === LLAVES_FALSAS.FINTOC_SECRET_KEY
  const noAutorizado = { error: { type: 'authentication_error', code: 'invalid_api_key', message: 'Invalid API Key provided: sk_test_***', doc_url: 'https://docs.fintoc.com', param: null } }
  const id = (p: string) => `${p}_${randomBytes(9).toString('base64url').replace(/[-_]/g, 'x')}`

  s.extra['POST /v2/checkout_sessions'] = (c: Record<string, unknown>) => {
    if (!autorizado()) return noAutorizado
    const faltan = ['amount', 'currency', 'success_url', 'cancel_url'].find((k) => c[k] === undefined)
    if (faltan) return { error: { type: 'invalid_request_error', code: 'missing_parameter', message: `Missing required param: ${faltan}`, param: faltan } }
    // como la API real: la misma Idempotency-Key devuelve lo mismo, y con otros datos es un error
    const llave = String(s.llamadas.at(-1)?.h['idempotency-key'] ?? '')
    const firma = JSON.stringify(c)
    const previa = llave ? porLlave.get(llave) : undefined
    if (previa) return previa.firma === firma ? previa.respuesta : { error: { type: 'invalid_request_error', code: 'invalid_idempotent_request', message: 'Keys for idempotent requests can only be used with the same parameters they were first used with.' } }
    const sid = id('cs')
    const ses: Sesion = {
      id: sid,
      object: 'checkout_session',
      mode: 'test',
      status: 'created',
      flow: 'payment',
      amount: Number(c.amount),
      currency: String(c.currency),
      success_url: String(c.success_url),
      cancel_url: String(c.cancel_url),
      redirect_url: `https://pay.fintoc.com/checkout/${sid}`,
      metadata: (c.metadata as Record<string, unknown>) ?? {},
      customer_email: (c.customer_email as string) ?? null,
      expires_at: String(c.expires_at ?? new Date(Date.now() + 86_400_000).toISOString()),
      payment_resource: null,
    }
    sesiones.set(sid, ses)
    if (llave) porLlave.set(llave, { firma, respuesta: ses })
    return ses
  }
  s.extra['GET /v2/checkout_sessions'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return noAutorizado
    const ses = sesiones.get(ruta.split(/[/?]/)[3] ?? '')
    return ses ?? { error: { type: 'invalid_request_error', code: 'missing_resource', message: 'No such checkout_session' } }
  }

  return {
    env: { ...LLAVES_FALSAS, FINTOC_URL: s.url },
    sesiones,
    /** La persona paga (o no) en la página de Fintoc. Devuelve el aviso checkout_session.finished que mandaría Fintoc, firmado. */
    pagar(idSesion: string, estado: 'succeeded' | 'failed' | 'requires_action' = 'succeeded', o: { modo?: 'test' | 'live'; t?: number; monto?: number } = {}) {
      const ses = sesiones.get(idSesion)
      if (!ses) throw new Error(`no hay sesión ${idSesion}`)
      ses.status = estado === 'failed' ? 'in_progress' : 'finished'
      ses.payment_resource = { payment_intent: { id: id('pi'), object: 'payment_intent', mode: ses.mode, amount: o.monto ?? ses.amount, currency: ses.currency, status: estado, payment_type: 'bank_transfer', metadata: {}, error_reason: null } }
      const crudo = JSON.stringify({ id: id('evt'), object: 'event', type: 'checkout_session.finished', mode: o.modo ?? 'test', created_at: new Date().toISOString(), data: ses })
      const t = o.t ?? Math.floor(Date.now() / 1000)
      return { crudo, firma: firmarAviso(crudo, t) }
    },
  }
}
