/**
 * PayPal de mentira sobre el arnés, con la forma de las respuestas de Orders v2 y de verify-webhook-signature
 * (https://developer.paypal.com/docs/api/orders/v2/). Revisa el Basic del token y el Bearer de cada llamada, respeta
 * PayPal-Request-Id (misma llave = misma respuesta) y responde ORDER_ALREADY_CAPTURED si se captura dos veces sin llave.
 * `aprobar(id)` hace lo que haría la persona en PayPal; `aviso(id)` arma un evento con sus cabeceras PAYPAL-*.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna cuenta). */
export const CLIENTE_FALSO = 'cliente-falso-de-pruebas'
export const SECRETO_FALSO = 'secreto-falso-de-pruebas'
export const WEBHOOK_FALSO = '8PT597110X687430LKGECATA'

interface Pedido { id: string; status: string; custom_id: string; currency_code: string; value: string; captura?: { id: string; status: string } }

export function montarFalso(s: Servicios) {
  const pedidos = new Map<string, Pedido>()
  const llaves = new Map<string, unknown>()
  const tokens = new Set<string>()
  /** firmas «válidas» de avisos: transmission_sig → evento tal cual se mandó */
  const firmas = new Map<string, string>()
  let rechazar = false
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (name: string, issue: string, message = issue) => ({ name, message, details: [{ issue, description: message }], debug_id: randomBytes(6).toString('hex') })
  const autorizado = () => tokens.has(String(h().authorization ?? '').replace(/^Bearer /, ''))
  const vista = (p: Pedido) => ({
    id: p.id,
    status: p.status,
    purchase_units: [
      {
        reference_id: 'default',
        custom_id: p.custom_id,
        amount: { currency_code: p.currency_code, value: p.value },
        ...(p.captura ? { payments: { captures: [{ id: p.captura.id, status: p.captura.status, custom_id: p.custom_id, amount: { currency_code: p.currency_code, value: p.value } }] } } : {}),
      },
    ],
    links: [
      { href: `${s.url}/checkoutnow?token=${p.id}`, rel: 'payer-action', method: 'GET' },
      { href: `${s.url}/v2/checkout/orders/${p.id}`, rel: 'self', method: 'GET' },
    ],
  })
  const conLlave = (fn: () => unknown) => {
    const llave = String(h()['paypal-request-id'] ?? '')
    if (llave && llaves.has(llave)) return llaves.get(llave)
    const r = fn()
    if (llave && !(r as { name?: string }).name) llaves.set(llave, r)
    return r
  }

  s.extra['POST /v1/oauth2/token'] = (cuerpo: unknown) => {
    const esperado = `Basic ${Buffer.from(`${CLIENTE_FALSO}:${SECRETO_FALSO}`).toString('base64')}`
    if (h().authorization !== esperado || String(cuerpo) !== 'grant_type=client_credentials') return { error: 'invalid_client', error_description: 'Client Authentication failed' }
    const t = `A21AA${randomBytes(16).toString('hex')}`
    tokens.add(t)
    return { scope: 'https://uri.paypal.com/services/payments/payment', access_token: t, token_type: 'Bearer', app_id: 'APP-80W284485P519543T', expires_in: 32400, nonce: 'n' }
  }
  s.extra['POST /v2/checkout/orders'] = (c: { intent?: string; purchase_units?: { custom_id?: string; amount?: { currency_code?: string; value?: string } }[]; payment_source?: { paypal?: { experience_context?: { return_url?: string } } } }, ruta: string) => {
    if (!autorizado()) return error('AUTHENTICATION_FAILURE', 'AUTHENTICATION_FAILURE', 'Authentication failed due to invalid authentication credentials or a missing Authorization header.')
    const m = /^\/v2\/checkout\/orders\/([^/]+)\/capture$/.exec(ruta)
    if (m) {
      return conLlave(() => {
        const p = pedidos.get(m[1]!)
        if (!p) return error('RESOURCE_NOT_FOUND', 'INVALID_RESOURCE_ID', 'Specified resource ID does not exist.')
        if (p.status === 'COMPLETED') return error('UNPROCESSABLE_ENTITY', 'ORDER_ALREADY_CAPTURED', 'Order already captured.')
        if (p.status !== 'APPROVED') return error('UNPROCESSABLE_ENTITY', 'ORDER_NOT_APPROVED', 'Payer has not yet approved the Order for payment.')
        if (rechazar) return error('UNPROCESSABLE_ENTITY', 'INSTRUMENT_DECLINED', 'The instrument presented was either declined by the processor or bank.')
        p.status = 'COMPLETED'
        p.captura = { id: `3C${randomBytes(7).toString('hex').toUpperCase()}`, status: 'COMPLETED' }
        return vista(p)
      })
    }
    return conLlave(() => {
      const u = c.purchase_units?.[0]
      if (c.intent !== 'CAPTURE' || !u?.amount?.currency_code || !/^\d+(\.\d{1,2})?$/.test(u.amount.value ?? '')) return error('INVALID_REQUEST', 'INVALID_PARAMETER_VALUE', 'Request is not well-formed.')
      if (!c.payment_source?.paypal?.experience_context?.return_url) return error('INVALID_REQUEST', 'MISSING_REQUIRED_PARAMETER', 'return_url is required.')
      const id = randomBytes(8).toString('hex').toUpperCase().slice(0, 17)
      const p: Pedido = { id, status: 'PAYER_ACTION_REQUIRED', custom_id: u.custom_id ?? '', currency_code: u.amount.currency_code, value: u.amount.value! }
      pedidos.set(id, p)
      return { id, status: p.status, links: vista(p).links }
    })
  }
  s.extra['GET /v2/checkout/orders'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return error('AUTHENTICATION_FAILURE', 'AUTHENTICATION_FAILURE', 'Authentication failed.')
    const p = pedidos.get(ruta.split(/[/?]/)[4] ?? '')
    return p ? vista(p) : error('RESOURCE_NOT_FOUND', 'INVALID_RESOURCE_ID', 'Specified resource ID does not exist.')
  }
  s.extra['POST /v1/notifications/verify-webhook-signature'] = (c: { transmission_sig?: string; webhook_id?: string; webhook_event?: unknown }) => {
    if (!autorizado()) return error('AUTHENTICATION_FAILURE', 'AUTHENTICATION_FAILURE', 'Authentication failed.')
    // el evento tiene que llegar tal cual se mandó (si el módulo lo cambia, la «firma» no calza)
    const crudo = JSON.stringify(c.webhook_event)
    const ok = c.webhook_id === WEBHOOK_FALSO && firmas.get(c.transmission_sig ?? '') === crudo
    return { verification_status: ok ? 'SUCCESS' : 'FAILURE' }
  }

  return {
    env: { PAYPAL_AMBIENTE: 'sandbox', PAYPAL_CLIENT_ID: CLIENTE_FALSO, PAYPAL_CLIENT_SECRET: SECRETO_FALSO, PAYPAL_WEBHOOK_ID: WEBHOOK_FALSO, PAYPAL_URL: s.url },
    pedidos,
    /** La persona aprueba el pago en PayPal. */
    aprobar(id: string) {
      const p = pedidos.get(id)
      if (!p || p.status !== 'PAYER_ACTION_REQUIRED') throw new Error('no hay pedido por aprobar con ese id')
      p.status = 'APPROVED'
    },
    /** La próxima captura la rechaza el banco. */
    rechazarTarjeta(si = true) {
      rechazar = si
    },
    /** El aviso que PayPal mandaría tras capturar, con sus cabeceras. */
    aviso(id: string, tipo = 'PAYMENT.CAPTURE.COMPLETED') {
      const p = pedidos.get(id)!
      const crudo = JSON.stringify({ id: `WH-${randomBytes(8).toString('hex').toUpperCase()}`, event_version: '1.0', create_time: new Date().toISOString(), resource_type: 'capture', event_type: tipo, resource: { id: p.captura?.id ?? p.id, status: 'COMPLETED', custom_id: p.custom_id, amount: { currency_code: p.currency_code, value: p.value }, supplementary_data: { related_ids: { order_id: p.id } } } })
      const firma = randomBytes(32).toString('base64')
      firmas.set(firma, crudo)
      const cabeceras = {
        'paypal-auth-algo': 'SHA256withRSA',
        'paypal-cert-url': 'https://api.sandbox.paypal.com/v1/notifications/certs/CERT-360caa42-fca2a594-a5cafa77',
        'paypal-transmission-id': randomBytes(8).toString('hex'),
        'paypal-transmission-sig': firma,
        'paypal-transmission-time': new Date().toISOString(),
      }
      return { crudo, cabeceras }
    },
  }
}
