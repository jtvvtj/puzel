/**
 * Openpay de mentira sobre el arnés, con la forma de las respuestas de la API v1 (https://documents.openpay.mx/docs/api/index.html,
 * «Cargos» y «Objeto Error»). Revisa la autenticación básica (llave privada como usuario, contraseña vacía), la cabecera
 * X-Forwarded-For y que el order_id no se repita (error 1006). `pagar(id)` hace lo que haría la persona (paga en la
 * tienda o transfiere) y devuelve el aviso charge.succeeded con la autenticación básica del webhook.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Datos de mentira (no son de ninguna cuenta). */
export const COMERCIO_FALSO = 'mzdtlnfalso0prueba01'
export const LLAVE_FALSA = 'sk_falsaParaPruebas0000000000'
export const WEBHOOK_FALSO = { usuario: 'avisos', clave: 'claveDeAvisosFalsa123' }

interface Cargo { id: string; amount: number; authorization: string | null; method: string; operation_type: 'in'; transaction_type: 'charge'; status: string; currency: string; creation_date: string; description: string; error_message: string | null; order_id: string; payment_method?: Record<string, string> }

export function montarFalso(s: Servicios) {
  const cargos = new Map<string, Cargo>()
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (http_code: number, error_code: number, description: string) => ({ category: 'request', description, http_code, error_code, request_id: randomBytes(8).toString('hex') })
  const revisar = () => (h().authorization === `Basic ${Buffer.from(`${LLAVE_FALSA}:`).toString('base64')}` ? null : error(401, 1002, 'The api key or merchant id are invalid'))
  const base = `/v1/${COMERCIO_FALSO}/charges`

  s.extra[`POST ${base}`] = (c: { method?: string; amount?: number; currency?: string; description?: string; order_id?: string; source_id?: string; device_session_id?: string; due_date?: string; customer?: { name?: string; email?: string } }) => {
    const malo = revisar()
    if (malo) return malo
    if (!h()['x-forwarded-for']) return error(400, 1001, 'X-Forwarded-For header is required')
    if (typeof c.amount !== 'number' || c.amount <= 0 || Math.round(c.amount * 100) !== c.amount * 100) return error(400, 1001, 'amount must be greater than 0 with up to two decimals')
    if (!c.description || !c.customer?.name) return error(400, 1001, 'description and customer are required')
    if ([...cargos.values()].some((x) => x.order_id === c.order_id)) return error(409, 1006, 'The orderId has already been processed')
    const id = `tr${randomBytes(12).toString('hex').slice(0, 18)}`
    const cargo: Cargo = { id, amount: c.amount, authorization: null, method: c.method!, operation_type: 'in', transaction_type: 'charge', status: 'in_progress', currency: c.currency ?? 'MXN', creation_date: new Date().toISOString(), description: c.description, error_message: null, order_id: c.order_id ?? '' }
    if (c.method === 'card') {
      if (!c.source_id || c.device_session_id?.length !== 32) return error(400, 1001, 'source_id and device_session_id are required')
      if (c.source_id === 'tokrechazadafalsa0001') return error(402, 3001, 'The card was declined')
      Object.assign(cargo, { status: 'completed', authorization: '801585' })
    }
    if (c.method === 'store') cargo.payment_method = { type: 'store', reference: `000020${id.toUpperCase()}0100009`, barcode_url: `https://sandbox-api.openpay.mx/barcode/000020${id.toUpperCase()}?width=1&height=45&text=false` }
    if (c.method === 'bank_account') cargo.payment_method = { type: 'bank_transfer', agreement: '1411217', bank: 'BBVA Bancomer', clabe: '012914002014112176', name: '11030021342311520255' }
    cargos.set(id, cargo)
    return cargo
  }
  s.extra[`GET ${base}`] = (_c: unknown, ruta: string) => revisar() ?? cargos.get(ruta.split(/[/?]/)[4] ?? '') ?? error(404, 1005, 'The requested resource doesn\'t exist')

  /** Lo que manda Openpay al webhook: el cuerpo y la cabecera Authorization con el usuario y la contraseña configurados. */
  const aviso = (cuerpo: unknown, w = WEBHOOK_FALSO) => ({ crudo: JSON.stringify(cuerpo), autorizacion: `Basic ${Buffer.from(`${w.usuario}:${w.clave}`).toString('base64')}` })
  return {
    env: { OPENPAY_AMBIENTE: 'pruebas', OPENPAY_ID_COMERCIO: COMERCIO_FALSO, OPENPAY_LLAVE_PRIVADA: LLAVE_FALSA, OPENPAY_WEBHOOK_USUARIO: WEBHOOK_FALSO.usuario, OPENPAY_WEBHOOK_CLAVE: WEBHOOK_FALSO.clave, OPENPAY_URL: s.url },
    cargos,
    aviso,
    /** La persona paga en la tienda o por transferencia. Devuelve el aviso charge.succeeded. */
    pagar(id: string) {
      const x = cargos.get(id)
      if (!x || x.status !== 'in_progress') throw new Error('no hay cargo por pagar con ese id')
      x.status = 'completed'
      return aviso({ type: 'charge.succeeded', event_date: new Date().toISOString(), transaction: x })
    },
  }
}
