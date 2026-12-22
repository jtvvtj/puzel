/**
 * Conekta de mentira sobre el arnés, con la forma de las respuestas de la API v2.3.0 de órdenes
 * (https://developers.conekta.com/reference/createorder). Revisa la llave Bearer y la versión en Accept, respeta
 * Idempotency-Key y firma los avisos como Conekta: RSA SHA-256 del cuerpo, en base64, en la cabecera DIGEST (con un
 * par de llaves de mentira creado al montar). `pagar(id)` hace lo que haría la persona y devuelve el aviso order.paid.
 */
import { generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Llave de mentira (no es de ninguna cuenta). */
export const LLAVE_FALSA = 'key_FalsaParaPruebas123'

interface Orden { id: string; livemode: boolean; amount: number; currency: string; payment_status: string; external_reference: string; metadata: Record<string, unknown>; checkout?: Record<string, unknown>; charges?: { object: 'list'; data: Record<string, unknown>[] } }

export function montarFalso(s: Servicios, o: { livemode?: boolean } = {}) {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const ordenes = new Map<string, Orden>()
  const llaves = new Map<string, Orden>()
  const livemode = o.livemode ?? false
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (type: string, code: string, message: string) => ({ object: 'error', type, log_id: randomBytes(12).toString('hex'), details: [{ code, message, debug_message: message, param: null }] })
  const revisar = () => {
    if (h().authorization !== `Bearer ${LLAVE_FALSA}`) return error('authentication_error', 'conekta.errors.authentication.missing_key', 'Acceso no autorizado.')
    if (h().accept !== 'application/vnd.conekta-v2.3.0+json') return error('parameter_validation_error', 'conekta.errors.parameter_validation.api_version', 'Versión de API no válida.')
    return null
  }

  s.extra['POST /orders'] = (c: { currency?: string; customer_info?: { name?: string; email?: string; phone?: string }; line_items?: { name?: string; unit_price?: number; quantity?: number }[]; external_reference?: string; metadata?: Record<string, unknown>; checkout?: { type?: string; success_url?: string }; charges?: { payment_method?: { type?: string; token_id?: string; expires_at?: number } }[] }) => {
    const malo = revisar()
    if (malo) return malo
    const llave = String(h()['idempotency-key'] ?? '')
    if (llave && llaves.has(llave)) return llaves.get(llave)
    if (c.currency !== 'MXN' || !c.customer_info?.email || !c.line_items?.length) return error('parameter_validation_error', 'conekta.errors.parameter_validation.order.required', 'Faltan datos de la orden.')
    if (c.line_items.some((x) => !Number.isInteger(x.unit_price) || (x.name ?? '').length < 3)) return error('parameter_validation_error', 'conekta.errors.parameter_validation.line_items.unit_price.invalid', 'El precio debe ser un entero.')
    const amount = c.line_items.reduce((t, x) => t + x.unit_price! * (x.quantity ?? 1), 0)
    const id = `ord_${randomBytes(9).toString('base64url').replace(/[-_]/g, 'x')}`
    const orden: Orden = { id, livemode, amount, currency: 'MXN', payment_status: 'pending_payment', external_reference: c.external_reference ?? '', metadata: c.metadata ?? {} }
    if (c.checkout) orden.checkout = { type: c.checkout.type, url: `https://pay.conekta.com/checkout/${randomBytes(16).toString('hex')}`, success_url: c.checkout.success_url, livemode }
    const pm = c.charges?.[0]?.payment_method
    if (pm?.type === 'cash') orden.charges = { object: 'list', data: [{ id: randomBytes(12).toString('hex'), status: 'pending_payment', amount, payment_method: { service_name: 'Cash', barcode_url: 'https://barcodes.conekta.com/sandbox_reference.png', object: 'cash_payment', type: 'cash', expires_at: pm.expires_at ?? 0, reference: '93000262276908' } }] }
    if (pm?.type === 'spei') orden.charges = { object: 'list', data: [{ id: randomBytes(12).toString('hex'), status: 'pending_payment', amount, payment_method: { object: 'bank_transfer_payment', type: 'spei', bank: 'STP', clabe: '646180111805034237', receiving_account_number: '646180111805034237', receiving_account_bank: 'STP', expires_at: pm.expires_at ?? 0 } }] }
    if (pm?.type === 'card') {
      const ok = pm.token_id === 'tok_test_visa_4242'
      orden.payment_status = ok ? 'paid' : 'declined'
      orden.charges = { object: 'list', data: [{ id: randomBytes(12).toString('hex'), status: ok ? 'paid' : 'declined', amount, payment_method: { object: 'card_payment', type: 'credit', last4: '4242', brand: 'visa' } }] }
    }
    ordenes.set(id, orden)
    if (llave) llaves.set(llave, orden)
    return { object: 'order', ...orden }
  }
  s.extra['GET /orders'] = (_c: unknown, ruta: string) => {
    const malo = revisar()
    if (malo) return malo
    const x = ordenes.get(ruta.split(/[/?]/)[2] ?? '')
    return x ? { object: 'order', ...x } : error('resource_not_found_error', 'conekta.errors.resource_not_found.entity', 'El recurso no ha sido encontrado.')
  }

  /** Firma un cuerpo como Conekta (RSA SHA-256, base64). */
  const firmar = (crudo: string) => sign('sha256', Buffer.from(crudo, 'utf8'), privateKey).toString('base64')
  return {
    env: { CONEKTA_AMBIENTE: livemode ? 'produccion' : 'pruebas', CONEKTA_LLAVE_PRIVADA: LLAVE_FALSA, CONEKTA_LLAVE_WEBHOOK: pem.replace(/\n/g, '\\n'), CONEKTA_URL: s.url },
    ordenes,
    firmar,
    /** La persona paga (en la página, en la tienda o por transferencia). Devuelve el aviso order.paid firmado. */
    pagar(id: string) {
      const x = ordenes.get(id)
      if (!x || x.payment_status !== 'pending_payment') throw new Error('no hay orden por pagar con ese id')
      x.payment_status = 'paid'
      const crudo = JSON.stringify({ data: { object: { object: 'order', ...x }, previous_attributes: { payment_status: 'pending_payment' } }, livemode, webhook_status: 'pending', id: randomBytes(12).toString('hex'), object: 'event', type: 'order.paid', created_at: Math.floor(Date.now() / 1000) })
      return { crudo, digest: firmar(crudo) }
    },
  }
}
