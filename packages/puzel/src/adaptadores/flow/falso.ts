/**
 * Flow de mentira sobre el arnés, con la forma de las respuestas de https://www.flow.cl/docs/api.html (PayResponse,
 * PaymentStatus y Error { code, message }). Revisa la apiKey y la firma `s` de cada llamada (en tiempo constante).
 * `pagar(token, resultado)` hace lo que haría la persona en la página de Flow. Los números de `code` en los errores son
 * de mentira (la documentación no publica la lista); el módulo solo mira que vengan `code` y `message`.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const API_KEY_FALSA = 'FALSA-0000-0000-PRUEBA'
export const SECRETO_FALSO = 'secreto_falso_solo_para_pruebas'

interface Orden { token: string; flowOrder: number; commerceOrder: string; subject: string; amount: number; currency: string; email: string; status: 1 | 2 | 3 | 4 }

const firma = (p: URLSearchParams) =>
  createHmac('sha256', SECRETO_FALSO)
    .update([...p.keys()].filter((k) => k !== 's').sort().map((k) => `${k}${p.get(k)}`).join(''))
    .digest('hex')
const igual = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export function montarFalso(s: Servicios) {
  const ordenes = new Map<string, Orden>()
  let siguiente = 8765456
  /** Revisa apiKey y firma como Flow; devuelve el error de Flow o null. */
  const revisar = (p: URLSearchParams) => {
    if (p.get('apiKey') !== API_KEY_FALSA) return { code: 108, message: 'Invalid apiKey' }
    if (!igual(p.get('s') ?? '', firma(p))) return { code: 108, message: 'Invalid signature' }
    return null
  }
  const estado = (o: Orden) => ({
    flowOrder: o.flowOrder,
    commerceOrder: o.commerceOrder,
    requestDate: '2026-12-21 12:32:11',
    status: o.status,
    subject: o.subject,
    currency: o.currency,
    amount: o.amount,
    payer: o.email,
    optional: null,
    pending_info: { media: null, date: null },
    paymentData: o.status === 2 ? { date: '2026-12-21 12:40:02', media: 'webpay', amount: o.amount, currency: 'CLP', fee: 551, balance: o.amount - 551, transferDate: '2026-12-24' } : { date: null, media: null, amount: null, currency: null, fee: null, balance: null, transferDate: null },
  })
  s.extra['POST /payment/create'] = (cuerpo: unknown) => {
    const p = new URLSearchParams(typeof cuerpo === 'string' ? cuerpo : '')
    const err = revisar(p)
    if (err) return err
    for (const k of ['commerceOrder', 'subject', 'amount', 'email', 'urlConfirmation', 'urlReturn']) if (!p.get(k)) return { code: 400, message: `Missing parameter ${k}` }
    if ([...ordenes.values()].some((o) => o.commerceOrder === p.get('commerceOrder'))) return { code: 1605, message: 'The commerceOrder has been previously paid' }
    const token = randomBytes(20).toString('hex').toUpperCase()
    const o: Orden = { token, flowOrder: siguiente++, commerceOrder: p.get('commerceOrder')!, subject: p.get('subject')!, amount: Number(p.get('amount')), currency: p.get('currency') ?? 'CLP', email: p.get('email')!, status: 1 }
    ordenes.set(token, o)
    return { url: `${s.url}/app/web/pay.php`, token, flowOrder: o.flowOrder }
  }
  s.extra['GET /payment/getStatus'] = (_c, ruta: string) => {
    const p = new URLSearchParams(ruta.split('?')[1] ?? '')
    const err = revisar(p)
    if (err) return err
    const o = ordenes.get(p.get('token') ?? '')
    return o ? estado(o) : { code: 105, message: 'Invalid token' }
  }
  s.extra['GET /payment/getStatusByCommerceId'] = (_c, ruta: string) => {
    const p = new URLSearchParams(ruta.split('?')[1] ?? '')
    const err = revisar(p)
    if (err) return err
    const o = [...ordenes.values()].find((x) => x.commerceOrder === p.get('commerceId'))
    return o ? estado(o) : { code: 105, message: 'No services available' }
  }
  return {
    env: { FLOW_API_KEY: API_KEY_FALSA, FLOW_SECRET_KEY: SECRETO_FALSO, FLOW_URL: s.url },
    ordenes,
    /** La persona paga (2), le rechazan (3) o se anula (4) en la página de Flow. */
    pagar(token: string, status: 2 | 3 | 4 = 2) {
      const o = ordenes.get(token)
      if (!o || o.status !== 1) throw new Error('no hay orden pendiente con ese token')
      o.status = status
    },
  }
}
