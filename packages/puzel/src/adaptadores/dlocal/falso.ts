/**
 * dLocal de mentira sobre el arnés, con la forma de las respuestas de la API de Payins 2.1 y de sus errores
 * ({ code, message }: https://docs.dlocal.com/reference/http-errors-payments.md). Revisa X-Login, X-Trans-Key y la
 * firma V2-HMAC-SHA256 de cada llamada. `pagar(id, estado)` hace lo que haría la persona en la página de pago y
 * devuelve el aviso (cuerpo y cabeceras) que mandaría dLocal, ya firmado.
 */
import { createHmac, randomUUID } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna cuenta). */
export const LLAVES_FALSAS = {
  DLOCAL_AMBIENTE: 'sandbox',
  DLOCAL_X_LOGIN: 'login-falso',
  DLOCAL_X_TRANS_KEY: 'trans-key-falsa',
  DLOCAL_SECRET_KEY: 'secreto-falso-para-pruebas',
}

const firmar = (fecha: string, cuerpo: string, login = LLAVES_FALSAS.DLOCAL_X_LOGIN, secreto = LLAVES_FALSAS.DLOCAL_SECRET_KEY) =>
  `V2-HMAC-SHA256, Signature: ${createHmac('sha256', secreto).update(`${login}${fecha}${cuerpo}`).digest('hex')}`

interface Pago { id: string; amount: number; currency: string; country: string; payment_method_id?: string; payment_method_type?: string; payment_method_flow: string; created_date: string; status: string; status_detail: string; status_code: string; order_id: string; notification_url: string; redirect_url: string; payer: unknown }

export function montarFalso(s: Servicios) {
  const pagos = new Map<string, Pago>()
  const porLlave = new Map<string, Pago>()
  /** null = la llamada viene bien firmada; si no, el error real de dLocal. */
  const revisar = (cuerpo: unknown) => {
    const h = s.llamadas.at(-1)!.h
    if (h['x-login'] !== LLAVES_FALSAS.DLOCAL_X_LOGIN || h['x-trans-key'] !== LLAVES_FALSAS.DLOCAL_X_TRANS_KEY) return { code: 3001, message: 'Invalid credentials.' }
    const texto = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
    if (h.authorization !== firmar(String(h['x-date']), texto) || h['x-version'] !== '2.1') return { code: 3001, message: 'Invalid credentials.' }
    return null
  }

  s.extra['POST /payments'] = (c: Record<string, unknown>) => {
    const mal = revisar(c)
    if (mal) return mal
    const falta = ['amount', 'currency', 'payment_method_flow', 'country', 'payer', 'order_id'].find((k) => c[k] === undefined)
    if (falta) return { code: 5001, message: `Missing parameter. ${falta}` }
    const llave = String(s.llamadas.at(-1)!.h['x-idempotency-key'] ?? '')
    if (llave && porLlave.has(llave)) return porLlave.get(llave)
    if ([...pagos.values()].some((p) => p.order_id === c.order_id)) return { code: 5009, message: 'Order ID is duplicated.' }
    const id = `D-4-${randomUUID()}`
    const p: Pago = {
      id,
      amount: Number(c.amount),
      currency: String(c.currency),
      country: String(c.country),
      payment_method_id: c.payment_method_id as string | undefined,
      payment_method_flow: String(c.payment_method_flow),
      created_date: new Date().toISOString().replace('Z', '+0000'),
      status: 'PENDING',
      status_detail: 'The payment is pending.',
      status_code: '100',
      order_id: String(c.order_id),
      notification_url: String(c.notification_url),
      redirect_url: `https://pay.dlocal.com/checkout/R-4-${randomUUID()}`,
      payer: c.payer,
    }
    pagos.set(id, p)
    if (llave) porLlave.set(llave, p)
    return p
  }
  s.extra['GET /payments'] = (cuerpo: unknown, ruta: string) => {
    const mal = revisar(cuerpo)
    if (mal) return mal
    return pagos.get(ruta.split(/[/?]/)[2] ?? '') ?? { code: 4000, message: 'Payment not found.' }
  }

  return {
    env: { ...LLAVES_FALSAS, DLOCAL_URL: s.url },
    pagos,
    /** La persona paga (o no) en la página de dLocal. Devuelve el aviso que dLocal manda a notification_url, firmado. */
    pagar(id: string, estado: 'PAID' | 'REJECTED' | 'CANCELLED' = 'PAID', o: { monto?: number; fecha?: string } = {}) {
      const p = pagos.get(id)
      if (!p) throw new Error(`no hay pago ${id}`)
      Object.assign(p, { status: estado, status_code: { PAID: '200', REJECTED: '300', CANCELLED: '400' }[estado], status_detail: `The payment was ${estado.toLowerCase()}.`, payment_method_type: 'CARD' }, o.monto !== undefined ? { amount: o.monto } : {})
      const crudo = JSON.stringify(p)
      const fecha = o.fecha ?? new Date().toISOString()
      return { crudo, cabeceras: { 'x-date': fecha, authorization: firmar(fecha, crudo), 'content-type': 'application/json' } as Record<string, string> }
    },
  }
}
