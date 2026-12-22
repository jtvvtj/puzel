/**
 * Tiendanube de mentira sobre el arnés, con la forma de las respuestas de la API 2025-03 (productos, pedidos, webhooks,
 * token de OAuth) y de sus errores ({ code, message, description }). Revisa el token Bearer y el User-Agent.
 * `aviso(evento, id)` devuelve un aviso firmado como lo manda Tiendanube.
 */
import { createHmac } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Claves de mentira (no son de ninguna app ni tienda). */
export const LLAVES_FALSAS = {
  TIENDANUBE_APP_ID: '123',
  TIENDANUBE_CLIENT_SECRET: 'secreto-de-app-falso',
  TIENDANUBE_USER_AGENT: 'App de prueba (pruebas@example.com)',
  TIENDANUBE_ACCESS_TOKEN: 'token-de-tienda-falso-61181d08b7e3',
  TIENDANUBE_STORE_ID: '789',
}
const CODIGO = 'codigo-de-instalacion-xyz'

export function firmarAviso(crudo: string, secreto = LLAVES_FALSAS.TIENDANUBE_CLIENT_SECRET) {
  return createHmac('sha256', secreto).update(crudo).digest('hex')
}

export function montarFalso(s: Servicios) {
  const base = `/2025-03/${LLAVES_FALSAS.TIENDANUBE_STORE_ID}`
  let siguiente = 1000
  const productos: Record<string, unknown>[] = [
    { id: 2435, name: { es: 'Ultra Ball', pt: 'Ultra Ball' }, published: true, variants: [{ id: 101, price: '10.00', stock_management: true, stock: 12, sku: 'UB-1' }] },
  ]
  const pedidos: Record<string, unknown>[] = [
    { id: 871254203, number: 101, status: 'open', payment_status: 'paid', total: '25990.00', currency: 'CLP', contact_email: 'cliente@correo.cl', created_at: '2026-12-20T10:00:00+0000' },
    { id: 871254204, number: 102, status: 'open', payment_status: 'pending', total: '9990.00', currency: 'CLP', contact_email: 'otra@correo.cl', created_at: '2026-12-21T10:00:00+0000' },
  ]
  const webhooks: Record<string, unknown>[] = []
  /** null = token y User-Agent bien; si no, el error real. */
  const revisar = () => {
    const h = s.llamadas.at(-1)!.h
    if (!h['user-agent'] || h['user-agent'] !== LLAVES_FALSAS.TIENDANUBE_USER_AGENT) return { code: 400, message: 'Bad Request', description: 'User-Agent header is required' }
    if (h.authorization !== `Bearer ${LLAVES_FALSAS.TIENDANUBE_ACCESS_TOKEN}`) return { code: 401, message: 'Unauthorized', description: 'Invalid access token' }
    return null
  }

  s.extra['POST /apps/authorize/token'] = (c: Record<string, unknown>) => {
    if (c.client_id !== LLAVES_FALSAS.TIENDANUBE_APP_ID || c.client_secret !== LLAVES_FALSAS.TIENDANUBE_CLIENT_SECRET) return { error: 'invalid_client', error_description: 'Invalid client credentials' }
    if (c.grant_type !== 'authorization_code' || c.code !== CODIGO) return { error: 'invalid_grant', error_description: 'The authorization code is invalid or expired' }
    return { access_token: LLAVES_FALSAS.TIENDANUBE_ACCESS_TOKEN, token_type: 'bearer', scope: 'read_orders,write_products', user_id: LLAVES_FALSAS.TIENDANUBE_STORE_ID }
  }
  s.extra[`GET ${base}/products`] = (_c: unknown, ruta: string) => revisar() ?? productos.slice(0, Number(new URL(ruta, 'http://x').searchParams.get('per_page') ?? 30))
  s.extra[`POST ${base}/products`] = (c: Record<string, unknown>) => {
    const mal = revisar()
    if (mal) return mal
    if (!c.name) return { name: ["can't be blank"] }
    const p = { id: siguiente++, name: { es: c.name }, description: { es: c.description ?? '' }, published: true, variants: ((c.variants as Record<string, unknown>[]) ?? []).map((v, i) => ({ id: siguiente + i, stock: null, sku: null, ...v })) }
    productos.push(p)
    return p
  }
  s.extra[`GET ${base}/orders`] = (_c: unknown, ruta: string) => {
    const mal = revisar()
    if (mal) return mal
    const u = new URL(ruta, 'http://x')
    const id = u.pathname.split('/')[4]
    if (id) return pedidos.find((p) => String(p.id) === id) ?? { code: 404, message: 'Not Found', description: 'Order with such id does not exist' }
    const pago = u.searchParams.get('payment_status')
    return pedidos.filter((p) => !pago || pago === 'any' || p.payment_status === pago)
  }
  s.extra[`POST ${base}/webhooks`] = (c: { event?: string; url?: string }) => {
    const mal = revisar()
    if (mal) return mal
    const w = { id: 8900 + webhooks.length, event: c.event, url: c.url, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    webhooks.push(w)
    return w
  }

  return {
    env: { ...LLAVES_FALSAS, TIENDANUBE_URL: s.url },
    codigo: CODIGO,
    productos,
    pedidos,
    webhooks,
    /** Un aviso firmado como los de Tiendanube: { store_id, event, id }. */
    aviso(evento: string, id: number, o: { tienda?: number } = {}) {
      const crudo = JSON.stringify({ store_id: o.tienda ?? Number(LLAVES_FALSAS.TIENDANUBE_STORE_ID), event: evento, id })
      return { crudo, firma: firmarAviso(crudo) }
    },
  }
}
