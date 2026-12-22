/**
 * Plexo de mentira sobre el arnés, con la forma de SessionDto, PaymentDto y ErrorResponse de su API REST
 * (https://plexo.gitbook.io/rest-api/api-reference/models.md). Revisa la autenticación básica clientId:apiKey.
 * `pagar(idSesion, estado)` hace lo que haría la persona en la página de pago y devuelve el aviso (sin firma, como el
 * real) que Plexo mandaría a paymentCallbackUrl.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna cuenta). */
export const LLAVES_FALSAS = {
  PLEXO_AMBIENTE: 'testing',
  PLEXO_CLIENT_ID: 'cliente-falso',
  PLEXO_API_KEY: 'api-key-falsa-para-pruebas',
  PLEXO_MERCHANT_ID: '12345',
}

interface Pago { id: string; sessionId: string; referenceId: string; invoiceNumber: string; status: string; flow: string; processingMethod: string; merchant: { id: number; name: string }; amount: { total: number; currency: string }; callbackUrl: string; metadata: Record<string, unknown>; transactions: unknown[] }
interface Sesion { id: string; referenceId: string; type: string; status: string; paymentId: string | null; expiresAt: string; actions: { rel: string; href: string; method: string }[]; paymentRequest: Record<string, unknown>; settings: Record<string, any> }

export function montarFalso(s: Servicios) {
  const sesiones = new Map<string, Sesion>()
  const pagos = new Map<string, Pago>()
  const usadas = new Set<string>()
  const basica = `Basic ${Buffer.from(`${LLAVES_FALSAS.PLEXO_CLIENT_ID}:${LLAVES_FALSAS.PLEXO_API_KEY}`).toString('base64')}`
  const error = (status: number, code: string, message: string) => ({ type: 'api-error', status, code, message, traceId: `0HMVG9K3R5T4J:${randomBytes(4).toString('hex')}` })
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === basica
  const hex = () => randomBytes(16).toString('hex')

  s.extra['POST /v1/sessions'] = (c: { merchantId?: number; referenceId?: string; type?: string; paymentRequest?: { referenceId?: string; invoiceNumber?: string; amount?: { total?: number; currency?: string }; metadata?: Record<string, unknown> }; settings?: Record<string, any> }) => {
    if (!autorizado()) return error(401, 'unauthorized', 'Invalid credentials')
    if (c.merchantId !== Number(LLAVES_FALSAS.PLEXO_MERCHANT_ID)) return error(403, 'forbidden', 'Access denied')
    if (c.type !== 'checkout' || !c.paymentRequest?.amount?.currency || !c.paymentRequest.referenceId) return error(400, 'validation-error', 'paymentRequest is required for checkout sessions')
    if (usadas.has(c.paymentRequest.referenceId)) return error(400, 'duplicated-reference-id', 'The payment referenceId is already in use for this merchant')
    usadas.add(c.paymentRequest.referenceId)
    const id = hex()
    const ses: Sesion = {
      id,
      referenceId: String(c.referenceId),
      type: 'checkout',
      status: 'pending',
      paymentId: null,
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      actions: [
        { rel: 'self', href: `https://checkout.plexo.com.uy/${id}?t=${hex()}`, method: 'REDIRECT' },
        { rel: 'self', href: `https://checkout.plexo.com.uy/e/${id}?t=${hex()}`, method: 'EMBEDDED' },
      ],
      paymentRequest: c.paymentRequest,
      settings: c.settings ?? {},
    }
    sesiones.set(id, ses)
    return ses
  }
  s.extra['GET /v1/payments'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return error(401, 'unauthorized', 'Invalid credentials')
    return pagos.get(ruta.split(/[/?]/)[3] ?? '') ?? error(404, 'payment-not-found', 'Payment not found')
  }

  return {
    env: { ...LLAVES_FALSAS, PLEXO_URL: s.url },
    sesiones,
    pagos,
    /** La persona paga (o no) en la página de Plexo. Devuelve el aviso que Plexo manda a paymentCallbackUrl (sin firma). */
    pagar(idSesion: string, estado: 'approved' | 'denied' | 'pending' = 'approved', o: { monto?: number; comercio?: number } = {}) {
      const ses = sesiones.get(idSesion)
      if (!ses) throw new Error(`no hay sesión ${idSesion}`)
      const pr = ses.paymentRequest as { referenceId: string; invoiceNumber: string; amount: { total: number; currency: string }; metadata?: Record<string, unknown> }
      const p: Pago = {
        id: hex(),
        sessionId: ses.id,
        referenceId: pr.referenceId,
        invoiceNumber: pr.invoiceNumber,
        status: estado,
        flow: 'redirect',
        processingMethod: 'checkout',
        merchant: { id: o.comercio ?? Number(LLAVES_FALSAS.PLEXO_MERCHANT_ID), name: 'Example Store' },
        amount: { total: o.monto ?? pr.amount.total, currency: pr.amount.currency },
        callbackUrl: String(ses.settings.callbacks?.paymentCallbackUrl ?? ''),
        metadata: pr.metadata ?? {},
        transactions: [{ type: 'purchase', status: estado, resultCode: estado === 'approved' ? '0' : '10' }],
      }
      pagos.set(p.id, p)
      ses.status = 'used'
      ses.paymentId = p.id
      return { crudo: JSON.stringify(p), pago: p }
    },
  }
}
