/**
 * Tilopay de mentira sobre el arnés, con la forma de las respuestas de la API v1 (https://tilopay.com/en/developers/api/autenticacion,
 * …/hosted-payment-page/process-payment, …/procesos-operativos/consult): login con apiuser/password → access_token,
 * processPayment → { type: '100', url }, consult → { type: '200', response: [ … environment: 'Test' ] }. Los errores
 * van como { type: '400', message } y el login malo como { error: 'Unauthorized' }. El orderNumber no se puede repetir.
 * `pagar(referencia, tarjeta)` hace lo que haría la persona en la página de pago.
 */
import { randomBytes, randomInt } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna cuenta). */
export const USUARIO_FALSO = 'usuarioFalso'
export const CLAVE_FALSA = 'claveFalsaDePruebas'
export const LLAVE_FALSA = 'FALSA-0000-1111-2222-PRUEBA'

interface Transaccion { id_tilopay: number; orderNumber: string; amount: string; currency: string; merchantId: string; code: string; response: string; auth: string; capture: string; card: string; last: string; environment: string; type: string; date: string }

export function montarFalso(s: Servicios, o: { entorno?: 'Test' | 'Production' } = {}) {
  const entorno = o.entorno ?? 'Test'
  const tokens = new Set<string>()
  const pedidos = new Map<string, { amount: string; currency: string }>()
  const transacciones: Transaccion[] = []
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const revisar = () => (tokens.has(String(h().authorization ?? '').replace(/^bearer /i, '')) ? null : { error: 'Unauthorized' })

  s.extra['POST /api/v1/login'] = (c: { apiuser?: string; password?: string }) => {
    if (c.apiuser !== USUARIO_FALSO || c.password !== CLAVE_FALSA) return { error: 'Unauthorized' }
    const t = randomBytes(24).toString('base64url')
    tokens.add(t)
    return { access_token: t, token_type: 'bearer', expires_in: 86400 }
  }
  s.extra['POST /api/v1/processPayment'] = (c: { key?: string; amount?: string; currency?: string; orderNumber?: string; redirect?: string; capture?: string; billToEmail?: string }) => {
    const malo = revisar()
    if (malo) return malo
    if (c.key !== LLAVE_FALSA) return { type: '403', message: 'Invalid key' }
    if (!/^\d+\.\d{2}$/.test(c.amount ?? '') || !c.currency || !c.orderNumber || !c.redirect || !c.billToEmail) return { type: '400', message: 'Missing required fields' }
    if (pedidos.has(c.orderNumber) || transacciones.some((x) => x.orderNumber === c.orderNumber)) return { type: '400', message: 'Transacción duplicada' }
    pedidos.set(c.orderNumber, { amount: c.amount!, currency: c.currency })
    return { type: '100', html: 'Use url redirect', url: `https://secure.tilopay.com/htmls/${c.orderNumber}_${randomInt(1e9)}file.html` }
  }
  s.extra['POST /api/v1/consult'] = (c: { key?: string; orderNumber?: string }) => {
    const malo = revisar()
    if (malo) return malo
    if (c.key !== LLAVE_FALSA) return { type: '403', message: 'Invalid key' }
    return { type: '200', message: '', response: transacciones.filter((x) => x.orderNumber === c.orderNumber) }
  }

  return {
    env: { TILOPAY_AMBIENTE: entorno === 'Test' ? 'pruebas' : 'produccion', TILOPAY_USUARIO_API: USUARIO_FALSO, TILOPAY_CLAVE_API: CLAVE_FALSA, TILOPAY_LLAVE: LLAVE_FALSA, TILOPAY_URL: s.url },
    transacciones,
    /** La persona paga en la página de Tilopay con una tarjeta de prueba. Devuelve la vuelta (los parámetros a volverA). */
    pagar(referencia: string, tarjeta = '4012000000020089', monto?: string) {
      const p = pedidos.get(referencia)
      if (!p) throw new Error('no hay pedido con esa referencia')
      const ok = tarjeta === '4012000000020089'
      const t: Transaccion = { id_tilopay: randomInt(100_000, 999_999), orderNumber: referencia, amount: monto ?? p.amount, currency: p.currency, merchantId: '88803956', code: ok ? '1' : '05', response: ok ? 'Transacción aprobada' : 'Transacción denegada', auth: ok ? '123456' : '', capture: 'Capture', card: tarjeta.slice(0, 4), last: tarjeta.slice(-4), environment: entorno, type: 'Payment', date: '2026-12-21 10:00:00' }
      transacciones.push(t)
      return new URLSearchParams({ code: t.code, description: t.response, auth: t.auth, order: referencia, tpt: String(t.id_tilopay), OrderHash: randomBytes(32).toString('hex'), returnData: '' })
    },
  }
}
