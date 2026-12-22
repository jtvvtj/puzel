/**
 * Mercado Pago de mentira sobre el arnés, con la forma de las respuestas de la API (preferencias y pagos). Revisa el
 * Access Token de la cabecera y la llave de idempotencia (misma llave = misma preferencia). `pagar(prefId, estado)` hace
 * lo que haría la persona en Checkout Pro y devuelve el aviso firmado que mandaría Mercado Pago.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Inventadas para la prueba: no sirven en Mercado Pago. */
const TOKEN = 'APP_USR-0000-falso-de-prueba'
const SECRETO = 'secreto-webhooks-de-mentira'

interface Preferencia { id: string; external_reference: string; total: number; moneda: string; cuerpo: Record<string, unknown> }
interface PagoFalso { id: number; status: string; status_detail: string; transaction_amount: number; currency_id: string; external_reference: string; live_mode: boolean }

export function montarFalso(s: Servicios) {
  const prefs = new Map<string, Preferencia>()
  const porLlave = new Map<string, Preferencia>()
  const pagos = new Map<string, PagoFalso>()
  let siguiente = 1_310_000_000
  const estado = { limite: false }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${TOKEN}`
  const noAutorizado = { message: 'invalid access token', error: 'unauthorized', status: 401, cause: [] }

  s.extra['POST /checkout/preferences'] = (c: { items?: { title?: string; quantity?: number; unit_price?: number; currency_id?: string }[]; external_reference?: string }) => {
    if (!autorizado()) return noAutorizado
    if (estado.limite) return { message: 'too many requests', error: 'too_many_requests', status: 429, cause: [] }
    const llave = String(s.llamadas.at(-1)?.h['x-idempotency-key'] ?? '')
    const antes = llave && porLlave.get(llave)
    const forma = (p: Preferencia) => ({ id: p.id, collector_id: 202809963, client_id: '6295877106812064', items: p.cuerpo.items, external_reference: p.external_reference, init_point: `https://www.mercadopago.cl/checkout/v1/redirect?pref_id=${p.id}`, sandbox_init_point: `https://sandbox.mercadopago.cl/checkout/v1/redirect?pref_id=${p.id}`, date_created: new Date().toISOString() })
    if (antes) return forma(antes)
    if (!c.items?.length || c.items.some((i) => !i.title || !i.quantity || !(Number(i.unit_price) > 0))) return { message: 'items invalid', error: 'invalid_items', status: 400, cause: [] }
    const p: Preferencia = { id: `202809963-${randomBytes(4).toString('hex')}-${randomBytes(2).toString('hex')}`, external_reference: c.external_reference ?? '', total: c.items.reduce((t, i) => t + i.unit_price! * i.quantity!, 0), moneda: c.items[0]!.currency_id ?? 'CLP', cuerpo: c as Record<string, unknown> }
    prefs.set(p.id, p)
    if (llave) porLlave.set(llave, p)
    return forma(p)
  }
  s.extra['GET /v1/payments'] = (_c, ruta) => {
    if (!autorizado()) return noAutorizado
    const p = pagos.get(ruta.split(/[/?]/)[3] ?? '')
    return p ?? { message: 'Payment not found', error: 'not_found', status: 404, cause: [] }
  }

  /** Firma como Mercado Pago: HMAC-SHA256 de «id:…;request-id:…;ts:…;». */
  const firmar = (dataId: string, solicitud: string, ts: string, secreto = SECRETO) => `ts=${ts},v1=${createHmac('sha256', secreto).update(`id:${dataId.toLowerCase()};request-id:${solicitud};ts:${ts};`).digest('hex')}`
  return {
    env: { MP_ACCESS_TOKEN: TOKEN, MP_WEBHOOK_SECRETO: SECRETO, MP_URL: s.url },
    preferencias: prefs,
    pagos,
    estado,
    firmar,
    /** La persona paga en Checkout Pro. Devuelve el aviso que Mercado Pago mandaría a notification_url. */
    pagar(prefId: string, status: 'approved' | 'rejected' | 'pending' = 'approved', monto?: number) {
      const p = prefs.get(prefId)
      if (!p) throw new Error('no hay preferencia con ese id')
      const pago: PagoFalso = { id: siguiente++, status, status_detail: status === 'approved' ? 'accredited' : status === 'rejected' ? 'cc_rejected_other_reason' : 'pending_waiting_payment', transaction_amount: monto ?? p.total, currency_id: p.moneda, external_reference: p.external_reference, live_mode: false }
      pagos.set(String(pago.id), pago)
      const id = String(pago.id)
      const solicitud = randomBytes(16).toString('hex')
      const ts = String(Date.now())
      return {
        pago,
        query: { type: 'payment', 'data.id': id },
        cabeceras: { 'x-signature': firmar(id, solicitud, ts), 'x-request-id': solicitud },
        cuerpo: { action: 'payment.created', api_version: 'v1', data: { id }, date_created: new Date().toISOString(), id: Number(id), live_mode: false, type: 'payment', user_id: 202809963 },
      }
    },
  }
}
