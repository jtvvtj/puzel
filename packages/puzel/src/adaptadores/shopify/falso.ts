/**
 * Shopify de mentira sobre el arnés: el token por client credentials grant (POST /admin/oauth/access_token, como el
 * ejemplo oficial github.com/Shopify/example-auth--client-credentials-grant) y la GraphQL Admin API con la forma de sus
 * respuestas (products, orders, productCreate). `firmarAviso` firma como Shopify (HMAC-SHA256 en base64).
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Credenciales de mentira (no son de ninguna app). */
export const ID_FALSO = 'id-de-app-falso'
export const SECRETO_FALSO = 'secreto-de-app-falso'

export const firmarAviso = (crudo: string, secreto = SECRETO_FALSO) => createHmac('sha256', secreto).update(crudo, 'utf8').digest('base64')

interface Producto { id: string; title: string; handle: string; status: string; totalInventory: number; priceRangeV2: { minVariantPrice: { amount: string; currencyCode: string } } }

export function montarFalso(s: Servicios) {
  const estado = { tokens: new Set<string>(), pedidosToken: 0, saturado: false, sinPermiso: false }
  const productos: Producto[] = [
    { id: 'gid://shopify/Product/1', title: 'Polera azul', handle: 'polera-azul', status: 'ACTIVE', totalInventory: 12, priceRangeV2: { minVariantPrice: { amount: '15990.0', currencyCode: 'CLP' } } },
    { id: 'gid://shopify/Product/2', title: 'Gorro de lana', handle: 'gorro-de-lana', status: 'ACTIVE', totalInventory: 3, priceRangeV2: { minVariantPrice: { amount: '8990.0', currencyCode: 'CLP' } } },
    { id: 'gid://shopify/Product/3', title: 'Bufanda', handle: 'bufanda', status: 'DRAFT', totalInventory: 0, priceRangeV2: { minVariantPrice: { amount: '0.0', currencyCode: 'CLP' } } },
  ]
  const pedidos = [
    { id: 'gid://shopify/Order/1002', name: '#1002', createdAt: '2026-12-20T15:00:00Z', displayFinancialStatus: 'PAID', displayFulfillmentStatus: 'UNFULFILLED', totalPriceSet: { shopMoney: { amount: '24980.0', currencyCode: 'CLP' } }, email: 'ana@correo.cl' },
    { id: 'gid://shopify/Order/1001', name: '#1001', createdAt: '2026-12-19T10:00:00Z', displayFinancialStatus: 'PENDING', displayFulfillmentStatus: 'FULFILLED', totalPriceSet: { shopMoney: { amount: '8990.0', currencyCode: 'CLP' } }, email: null },
  ]
  const pagina = <T>(lista: T[], v: { first?: number; after?: string | null }) => {
    const desde = v.after ? Number(Buffer.from(v.after, 'base64').toString()) : 0
    const nodes = lista.slice(desde, desde + (v.first ?? 10))
    const fin = desde + nodes.length
    return { nodes, pageInfo: { hasNextPage: fin < lista.length, endCursor: nodes.length ? Buffer.from(String(fin)).toString('base64') : null } }
  }

  s.extra['POST /admin/oauth/access_token'] = (cuerpo: unknown) => {
    const d = new URLSearchParams(typeof cuerpo === 'string' ? cuerpo : '')
    estado.pedidosToken++
    if (d.get('grant_type') !== 'client_credentials') return { error: 'unsupported_grant_type' }
    if (d.get('client_id') !== ID_FALSO || d.get('client_secret') !== SECRETO_FALSO) return { error: 'invalid_client', error_description: 'Client authentication failed' }
    const token = `shpat_${randomBytes(16).toString('hex')}`
    estado.tokens.add(token)
    return { access_token: token, scope: 'read_products,write_products,read_orders', expires_in: 86399 }
  }
  s.extra['POST /admin/api'] = (c: { query?: string; variables?: Record<string, unknown> }) => {
    if (!estado.tokens.has(String(s.llamadas.at(-1)?.h['x-shopify-access-token'] ?? ''))) return { errors: [{ message: '[API] Invalid API key or access token (unrecognized login or wrong password)' }] }
    if (estado.saturado) return { errors: [{ message: 'Throttled', extensions: { code: 'THROTTLED' } }] }
    const q = c.query ?? ''
    const v = (c.variables ?? {}) as { first?: number; after?: string | null; product?: { title?: string; status?: string } }
    if (q.includes('productCreate')) {
      if (estado.sinPermiso) return { errors: [{ message: 'Access denied for productCreate field. Required access: `write_products` access scope.', extensions: { code: 'ACCESS_DENIED' } }] }
      if (!v.product?.title) return { data: { productCreate: { product: null, userErrors: [{ field: ['title'], message: "Title can't be blank" }] } } }
      const p: Producto = { id: `gid://shopify/Product/${productos.length + 1}`, title: v.product.title, handle: v.product.title.toLowerCase().replace(/\s+/g, '-'), status: v.product.status ?? 'ACTIVE', totalInventory: 0, priceRangeV2: { minVariantPrice: { amount: '0.0', currencyCode: 'CLP' } } }
      productos.push(p)
      return { data: { productCreate: { product: { id: p.id, title: p.title, status: p.status }, userErrors: [] } } }
    }
    if (q.includes('orders(')) return { data: { orders: pagina(pedidos, v) } }
    if (q.includes('products(')) return { data: { products: pagina(productos, v) } }
    return { errors: [{ message: 'Field does not exist' }] }
  }
  return { env: { SHOPIFY_TIENDA: 'tienda-de-prueba', SHOPIFY_CLIENT_ID: ID_FALSO, SHOPIFY_CLIENT_SECRET: SECRETO_FALSO, SHOPIFY_URL: s.url }, estado, productos }
}
