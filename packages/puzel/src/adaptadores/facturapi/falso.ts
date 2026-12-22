/**
 * Facturapi de mentira sobre el arnés, con la forma de las respuestas de la API v2 (https://docs.facturapi.io/api/,
 * especificación en https://docs.facturapi.io/redocusaurus/api-es.yaml). Revisa la llave Bearer, responde los errores
 * como { ok: false, message, status, code }, respeta idempotency_key (409 idempotency_key_in_use) y marca livemode.
 * Las descargas (PDF/XML/ZIP) son bytes, que el arnés no sabe responder: la prueba las imita aparte.
 */
import { randomBytes, randomUUID } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Llave de mentira (no es de ninguna cuenta). */
export const LLAVE_FALSA = 'sk_test_' + 'FalsaParaPruebas0000'

interface Factura { id: string; created_at: string; livemode: boolean; status: string; cancellation_status: string; type: 'I'; customer: Record<string, unknown>; total: number; uuid: string; folio_number: number; series: string; external_id?: string; idempotency_key?: string; payment_form: string; payment_method: string; verification_url: string; items: unknown[] }

export function montarFalso(s: Servicios, o: { livemode?: boolean } = {}) {
  const livemode = o.livemode ?? false
  const clientes = new Map<string, Record<string, unknown>>()
  const facturas = new Map<string, Factura>()
  let folio = 0
  const h = () => s.llamadas.at(-1)?.h ?? {}
  const error = (status: number, code: string, message: string, path?: string) => ({ ok: false, message, status, code, ...(path ? { location: 'body', path } : {}) })
  const revisar = () => (h().authorization === `Bearer ${LLAVE_FALSA}` ? null : error(401, 'unauthorized', 'La llave secreta no es válida.'))
  const nuevoId = () => randomBytes(12).toString('hex')

  s.extra['POST /customers'] = (c: { legal_name?: string; tax_id?: string; tax_system?: string; address?: { zip?: string } }) => {
    const malo = revisar()
    if (malo) return malo
    if (c.tax_id === 'XXX010101XX1') return error(400, 'invalid_tax_info', 'El RFC del receptor no está en la lista de RFC inscritos no cancelados en el SAT.', 'tax_id')
    const x = { id: nuevoId(), created_at: new Date().toISOString(), livemode, legal_name: c.legal_name, tax_id: c.tax_id, tax_system: c.tax_system, address: c.address }
    clientes.set(x.id, x)
    return x
  }
  s.extra['POST /invoices'] = (c: { customer?: string | Record<string, unknown>; items?: { quantity?: number; product?: { price?: number; product_key?: string } }[]; payment_form?: string; payment_method?: string; external_id?: string; idempotency_key?: string }) => {
    const malo = revisar()
    if (malo) return malo
    if (c.idempotency_key && [...facturas.values()].some((x) => x.idempotency_key === c.idempotency_key)) return error(409, 'idempotency_key_in_use', 'La clave de idempotencia (idempotency_key) ya está siendo usada.')
    const cliente = typeof c.customer === 'string' ? clientes.get(c.customer) : c.customer
    if (!cliente) return error(404, 'resource_not_found', 'No se encontró el cliente.', 'customer')
    if (!c.items?.length || c.items.some((x) => !/^[0-9]{8}$/.test(x.product?.product_key ?? ''))) return error(400, 'invalid_request', 'La clave de producto no es válida.', 'items.0.product.product_key')
    const total = c.items.reduce((t, x) => t + (x.product?.price ?? 0) * (x.quantity ?? 1), 0)
    const f: Factura = { id: nuevoId(), created_at: new Date().toISOString(), livemode, status: 'valid', cancellation_status: 'none', type: 'I', customer: cliente, total: Math.round(total * 100) / 100, uuid: randomUUID().toUpperCase(), folio_number: ++folio, series: 'F', payment_form: c.payment_form!, payment_method: c.payment_method!, verification_url: 'https://verificacfdi.facturaelectronica.sat.gob.mx/default.aspx?id=…', items: c.items, ...(c.external_id ? { external_id: c.external_id } : {}), ...(c.idempotency_key ? { idempotency_key: c.idempotency_key } : {}) }
    facturas.set(f.id, f)
    return f
  }
  s.extra['GET /invoices'] = (_c: unknown, ruta: string) => {
    const malo = revisar()
    if (malo) return malo
    const [, , id, formato] = ruta.split(/[/?]/)
    const f = facturas.get(id ?? '')
    if (!f) return error(404, 'resource_not_found', 'No se encontró la factura.')
    if (formato) return error(400, 'invalid_request', 'El servidor de mentira no descarga archivos.')
    return f
  }
  s.extra['DELETE /invoices'] = (_c: unknown, ruta: string) => {
    const malo = revisar()
    if (malo) return malo
    const url = new URL(ruta, 'http://x')
    const f = facturas.get(url.pathname.split('/')[2] ?? '')
    if (!f) return error(404, 'resource_not_found', 'No se encontró la factura.')
    if (f.status === 'canceled') return error(400, 'invalid_request', 'La factura ya está cancelada.')
    const motivo = url.searchParams.get('motive')
    if (!motivo) return error(400, 'invalid_request', 'El motivo es requerido.', 'motive')
    if ((motivo === '01' || motivo === '04') && !url.searchParams.get('substitution')) return error(400, 'invalid_request', 'La factura sustituta es requerida.', 'substitution')
    // si el total pasa de 500 pesos, el cliente tiene que aceptar la cancelación
    if (f.total > 500) f.cancellation_status = 'pending'
    else Object.assign(f, { status: 'canceled', cancellation_status: 'accepted' })
    return f
  }

  return { env: { FACTURAPI_AMBIENTE: livemode ? 'produccion' : 'pruebas', FACTURAPI_LLAVE: LLAVE_FALSA, FACTURAPI_URL: s.url }, clientes, facturas }
}
