/**
 * Wompi de mentira sobre el arnés, con la forma de las respuestas de la API v1 ({ data: … }) y de los eventos
 * firmados (https://docs.wompi.co/docs/colombia/eventos/). Revisa la llave privada de la cabecera.
 * `pagar(referencia, monto, estado)` hace lo que haría la persona en el checkout y devuelve el evento que mandaría Wompi.
 */
import { createHash, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Llaves de mentira con los prefijos de sandbox (no son de ninguna cuenta). */
export const LLAVES_FALSAS = {
  WOMPI_LLAVE_PUBLICA: 'pub_test_falsa-para-pruebas',
  WOMPI_LLAVE_PRIVADA: 'prv_test_falsa-para-pruebas',
  WOMPI_SECRETO_INTEGRIDAD: 'test_integrity_falso-para-pruebas',
  WOMPI_SECRETO_EVENTOS: 'test_events_falso-para-pruebas',
}

interface Transaccion { id: string; status: string; reference: string; amount_in_cents: number; currency: string; payment_method_type: string; customer_email: string }

/** Firma un evento como Wompi: SHA-256 de los valores de las propiedades + timestamp + secreto de eventos. */
export function firmarEvento(data: { transaction: Transaccion }, propiedades: string[], timestamp: number, secreto = LLAVES_FALSAS.WOMPI_SECRETO_EVENTOS) {
  const valores = propiedades.map((p) => String((data.transaction as unknown as Record<string, unknown>)[p.split('.')[1]!]))
  return createHash('sha256').update(valores.join('') + timestamp + secreto).digest('hex').toUpperCase()
}

export function montarFalso(s: Servicios) {
  const transacciones = new Map<string, Transaccion>()
  const links = new Map<string, Record<string, unknown>>()
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${LLAVES_FALSAS.WOMPI_LLAVE_PRIVADA}`
  const noAutorizado = { error: { type: 'INVALID_ACCESS_TOKEN', reason: 'Se esperaba una llave privada' } }

  s.extra['GET /v1/transactions'] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return noAutorizado
    const t = transacciones.get(ruta.split(/[/?]/)[3] ?? '')
    return t ? { data: t } : { error: { type: 'NOT_FOUND_ERROR', reason: 'La entidad solicitada no existe' } }
  }
  s.extra['POST /v1/payment_links'] = (c: Record<string, unknown>) => {
    if (!autorizado()) return noAutorizado
    const faltan = ['name', 'description', 'single_use', 'collect_shipping'].filter((k) => c[k] === undefined)
    if (faltan.length) return { error: { type: 'INPUT_VALIDATION_ERROR', messages: Object.fromEntries(faltan.map((k) => [k, ['Es requerido']])) } }
    const id = randomBytes(4).toString('base64url').slice(0, 6)
    const link = { id, active: true, ...c }
    links.set(id, link)
    return { data: link }
  }

  return {
    env: { ...LLAVES_FALSAS, WOMPI_URL: s.url },
    transacciones,
    links,
    /** La persona paga en el checkout de Wompi. Devuelve el evento que Wompi mandaría a tu servidor, ya firmado. */
    pagar(referencia: string, monto: number, estado: 'APPROVED' | 'DECLINED' | 'ERROR' | 'VOIDED' = 'APPROVED', o: { ambiente?: 'test' | 'prod'; propiedades?: string[] } = {}) {
      const t: Transaccion = { id: `1234-${Math.floor(Date.now() / 1000)}-${randomBytes(3).readUIntBE(0, 3) % 100000}`, status: estado, reference: referencia, amount_in_cents: monto, currency: 'COP', payment_method_type: 'CARD', customer_email: 'cliente@correo.co' }
      transacciones.set(t.id, t)
      const propiedades = o.propiedades ?? ['transaction.id', 'transaction.status', 'transaction.amount_in_cents']
      const timestamp = Math.floor(Date.now() / 1000)
      const data = { transaction: t }
      const checksum = firmarEvento(data, propiedades, timestamp)
      const crudo = JSON.stringify({ event: 'transaction.updated', data, environment: o.ambiente ?? 'test', signature: { properties: propiedades, checksum }, timestamp, sent_at: new Date().toISOString() })
      return { crudo, checksum, transaccion: t }
    },
  }
}
