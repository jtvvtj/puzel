/**
 * Webpay Plus de mentira sobre el arnés, con la forma de las respuestas de la API REST v1.2. Revisa el código de comercio
 * y la llave de la cabecera (los públicos de integración). `pagar(token, aprobado)` hace lo que haría la persona en el
 * formulario de Transbank; después el módulo confirma.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

const RUTA = '/rswebpaytransaction/api/webpay/v1.2/transactions'
const CODIGO = '597055555532'
const LLAVE = '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C'

interface Transaccion { token: string; buy_order: string; session_id: string; amount: number; estado: 'creada' | 'pagada' | 'rechazada' | 'confirmada'; aprobado: boolean; devuelto: number }

export function montarFalso(s: Servicios) {
  const tx = new Map<string, Transaccion>()
  const autorizado = () => {
    const h = s.llamadas.at(-1)?.h ?? {}
    return h['tbk-api-key-id'] === CODIGO && h['tbk-api-key-secret'] === LLAVE
  }
  const respuesta = (t: Transaccion) => ({
    vci: t.aprobado ? 'TSY' : 'TSN',
    amount: t.amount,
    status: t.aprobado ? (t.devuelto >= t.amount ? 'REVERSED' : 'AUTHORIZED') : 'FAILED',
    buy_order: t.buy_order,
    session_id: t.session_id,
    card_detail: { card_number: '6623' },
    accounting_date: '1221',
    transaction_date: new Date().toISOString(),
    authorization_code: t.aprobado ? '1213' : '000000',
    payment_type_code: 'VN',
    response_code: t.aprobado ? 0 : -1,
    installments_number: 0,
  })
  const tokenDe = (ruta: string) => ruta.slice(RUTA.length + 1).split(/[/?]/)[0] ?? ''
  s.extra[`POST ${RUTA}`] = (c: { buy_order?: string; session_id?: string; amount?: number; return_url?: string; }, ruta) => {
    if (!autorizado()) return { error_message: 'Not Authorized' }
    if (ruta.endsWith('/refunds')) {
      const t = tx.get(tokenDe(ruta))
      const monto = Number((c as { amount?: number }).amount)
      if (!t || t.estado !== 'confirmada' || !t.aprobado) return { error_message: 'Transaction not found or not authorized' }
      if (t.devuelto + monto > t.amount) return { error_message: 'Amount exceeds the available balance' }
      t.devuelto += monto
      return { type: 'NULLIFIED', authorization_code: '123456', authorization_date: new Date().toISOString(), nullified_amount: monto, balance: t.amount - t.devuelto, response_code: 0 }
    }
    if (!c.buy_order || !c.session_id || !Number.isInteger(c.amount) || !c.return_url) return { error_message: 'Invalid request' }
    const token = `01ab${randomBytes(30).toString('hex')}`
    tx.set(token, { token, buy_order: c.buy_order, session_id: c.session_id, amount: c.amount!, estado: 'creada', aprobado: false, devuelto: 0 })
    return { token, url: `${s.url}/webpayserver/initTransaction` }
  }
  s.extra[`PUT ${RUTA}`] = (_c, ruta) => {
    if (!autorizado()) return { error_message: 'Not Authorized' }
    const t = tx.get(tokenDe(ruta))
    if (!t) return { error_message: 'Invalid value for parameter: token' }
    if (t.estado === 'confirmada') return { error_message: 'Transaction already locked by another process' }
    if (t.estado === 'creada') return { error_message: 'Invalid status 0 for transaction while authorizing' }
    t.estado = 'confirmada'
    return respuesta(t)
  }
  s.extra[`GET ${RUTA}`] = (_c, ruta) => {
    if (!autorizado()) return { error_message: 'Not Authorized' }
    const t = tx.get(tokenDe(ruta))
    return t ? respuesta(t) : { error_message: 'Invalid value for parameter: token' }
  }
  return {
    env: { WEBPAY_URL: s.url },
    transacciones: tx,
    /** La persona paga (o le rechazan la tarjeta) en el formulario de Transbank. */
    pagar(token: string, aprobado = true) {
      const t = tx.get(token)
      if (!t || t.estado !== 'creada') throw new Error('no hay transacción por pagar con ese token')
      Object.assign(t, { estado: aprobado ? 'pagada' : 'rechazada', aprobado })
    },
  }
}
