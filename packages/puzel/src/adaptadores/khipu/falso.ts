/**
 * Khipu de mentira sobre el arnés (API de pagos instantáneos 3.0): POST /v3/payments, GET y DELETE /v3/payments/{id},
 * con los nombres de campos de la documentación oficial. Revisa la cabecera x-api-key. `pagar(id)` hace lo que haría la
 * persona en DemoBank y devuelve el aviso firmado (cuerpo crudo + cabecera x-khipu-signature) que Khipu mandaría.
 * El cuerpo de error real no está documentado: aquí se responde { message } (el arnés siempre responde 200).
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const API_KEY_FALSA = 'khipu-clave-falsa-para-pruebas'
export const SECRETO_FALSO = 'secreto-falso-de-la-cuenta-de-cobro'

interface Pago { payment_id: string; subject: string; amount: number; currency: string; transaction_id: string; notify_url?: string; status: 'pending' | 'verifying' | 'done'; status_detail: string }

export function montarFalso(s: Servicios) {
  const pagos = new Map<string, Pago>()
  const autorizado = () => s.llamadas.at(-1)?.h['x-api-key'] === API_KEY_FALSA
  const idDe = (ruta: string) => ruta.split(/[/?]/)[3] ?? ''
  const completo = (p: Pago) => ({
    payment_id: p.payment_id,
    payment_url: `https://khipu.com/payment/info/${p.payment_id}`,
    simplified_transfer_url: `https://app.khipu.com/payment/simplified/${p.payment_id}`,
    transfer_url: `https://khipu.com/payment/manual/${p.payment_id}`,
    app_url: `khipu:///pos/${p.payment_id}`,
    ready_for_terminal: false,
    receiver_id: 990939,
    subject: p.subject,
    amount: p.amount.toFixed(4),
    currency: p.currency,
    status: p.status,
    status_detail: p.status_detail,
    transaction_id: p.transaction_id,
    notify_api_version: '3.0',
    bank: p.status === 'done' ? 'DemoBank' : '',
    payment_method: p.status === 'done' ? 'simplified_transfer' : 'not_available',
  })
  s.extra['POST /v3/payments'] = (c: { subject?: string; amount?: number; currency?: string; transaction_id?: string; notify_url?: string }) => {
    if (!autorizado()) return { message: 'Invalid API key' }
    if (!c.subject || typeof c.amount !== 'number' || !c.currency) return { message: 'Bad request' }
    const p: Pago = { payment_id: randomBytes(9).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, 'x').slice(0, 12), subject: c.subject, amount: c.amount, currency: c.currency, transaction_id: String(c.transaction_id ?? ''), notify_url: c.notify_url, status: 'pending', status_detail: 'pending' }
    pagos.set(p.payment_id, p)
    const { payment_id, payment_url, simplified_transfer_url, transfer_url, app_url, ready_for_terminal } = completo(p)
    return { payment_id, payment_url, simplified_transfer_url, transfer_url, app_url, ready_for_terminal }
  }
  s.extra['GET /v3/payments'] = (_c, ruta: string) => {
    if (!autorizado()) return { message: 'Invalid API key' }
    const p = pagos.get(idDe(ruta))
    return p ? completo(p) : { message: 'Not found' }
  }
  s.extra['DELETE /v3/payments'] = (_c, ruta: string) => {
    if (!autorizado()) return { message: 'Invalid API key' }
    const p = pagos.get(idDe(ruta))
    if (!p || p.status !== 'pending') return { message: 'Payment can not be deleted' }
    pagos.delete(p.payment_id)
    return { message: 'Message.' }
  }
  return {
    env: { KHIPU_API_KEY: API_KEY_FALSA, KHIPU_SECRETO: SECRETO_FALSO, KHIPU_URL: s.url },
    pagos,
    /** La persona paga en DemoBank: el cobro queda «done» y se arma el aviso 3.0 firmado como lo manda Khipu. */
    pagar(id: string, t = Date.now()) {
      const p = pagos.get(id)
      if (!p || p.status !== 'pending') throw new Error('no hay cobro pendiente con ese id')
      Object.assign(p, { status: 'done', status_detail: 'normal' })
      const cuerpo = JSON.stringify({ payment_id: p.payment_id, receiver_id: 990939, subject: p.subject, amount: p.amount.toFixed(4), discount: '0.0000', currency: p.currency, bank: 'DemoBank', bank_id: 'Bawdf', payer_name: 'Cobrador de desarrollo', payer_email: 'test@khipu.com', personal_identifier: '11.111.111-1', out_of_date_conciliation: false, transaction_id: p.transaction_id, payment_method: 'simplified_transfer', conciliation_date: new Date(t).toISOString() })
      const firma = createHmac('sha256', SECRETO_FALSO).update(`${t}.${cuerpo}`).digest('base64')
      return { cuerpo, cabecera: `t=${t},s=${firma}` }
    },
  }
}
