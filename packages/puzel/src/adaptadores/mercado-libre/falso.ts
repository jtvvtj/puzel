/**
 * Mercado Libre de mentira sobre el arnés, con la forma de las respuestas de la API (OAuth, usuarios de prueba,
 * artículos y pedidos). El refresco es de un solo uso, como en el real. `autorizar()` hace lo que haría el vendedor al
 * dar permiso y devuelve el code; `vender(itemId)` crea un pedido pagado.
 */
import { createHash, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

/** Inventados para la prueba: no sirven en Mercado Libre. */
const APP_ID = '1620218256833906'
const SECRETO = 'secreto-de-mentira-para-pruebas'
const VENDEDOR = 1234567

export function montarFalso(s: Servicios) {
  const codigos = new Map<string, { reto?: string }>()
  const accesos = new Set<string>()
  let refrescoVigente = ''
  const articulos: { id: string; title: string; status: string; price: number; currency_id: string; available_quantity: number }[] = []
  const pedidos: Record<string, unknown>[] = []
  const estado = { limite: false, formularios: [] as URLSearchParams[] }
  const error = (status: number, err: string, message: string) => ({ message, error: err, status, cause: [] })
  const autorizado = () => {
    const h = String(s.llamadas.at(-1)?.h.authorization ?? '')
    return h.startsWith('Bearer ') && accesos.has(h.slice(7))
  }
  const nuevos = () => {
    const acceso = `APP_USR-${APP_ID}-122120-${randomBytes(12).toString('hex')}-${VENDEDOR}`
    refrescoVigente = `TG-${randomBytes(12).toString('hex')}-${VENDEDOR}`
    accesos.add(acceso)
    return { access_token: acceso, token_type: 'bearer', expires_in: 21600, scope: 'offline_access read write', user_id: VENDEDOR, refresh_token: refrescoVigente }
  }

  s.extra['POST /oauth/token'] = (crudo: string) => {
    const f = new URLSearchParams(typeof crudo === 'string' ? crudo : '')
    estado.formularios.push(f)
    if (s.llamadas.at(-1)?.h['content-type'] !== 'application/x-www-form-urlencoded') return { error: 'invalid_request', error_description: 'content-type', status: 400 }
    if (f.get('client_id') !== APP_ID || f.get('client_secret') !== SECRETO) return { error: 'invalid_client', error_description: 'invalid client_id or client_secret', status: 400 }
    const malo = { error: 'invalid_grant', error_description: 'Error validating grant. Your authorization code or refresh token may be expired or it was already used', status: 400, cause: [] }
    if (f.get('grant_type') === 'authorization_code') {
      const c = codigos.get(f.get('code') ?? '')
      if (!c || f.get('redirect_uri') !== 'https://mi.app/ml/vuelta') return malo
      if (c.reto && createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') !== c.reto) return malo
      codigos.delete(f.get('code')!)
      return nuevos()
    }
    if (f.get('grant_type') === 'refresh_token') {
      if (!refrescoVigente || f.get('refresh_token') !== refrescoVigente) return malo
      return nuevos()
    }
    return { error: 'unsupported_grant_type', error_description: 'grant_type', status: 400 }
  }
  s.extra['POST /users/test_user'] = (c: { site_id?: string }) => {
    if (!autorizado()) return error(401, 'unauthorized', 'invalid access token')
    return { id: 120506781, nickname: `TEST${c.site_id}0548`, password: 'qatest328', site_status: 'active' }
  }
  s.extra['GET /users'] = (_c, ruta) => {
    if (!autorizado()) return error(401, 'unauthorized', 'invalid access token')
    if (estado.limite) return error(429, 'local_rate_limited', 'Too many requests')
    const u = new URL(ruta, 'http://x')
    if (u.pathname !== `/users/${VENDEDOR}/items/search`) return error(403, 'forbidden', 'caller.id does not match')
    const lista = articulos.filter((a) => !u.searchParams.get('status') || a.status === u.searchParams.get('status'))
    const desde = Number(u.searchParams.get('offset') ?? 0)
    const cuantos = Number(u.searchParams.get('limit') ?? 50)
    return { seller_id: String(VENDEDOR), query: null, paging: { limit: cuantos, offset: desde, total: lista.length }, results: lista.slice(desde, desde + cuantos).map((a) => a.id), orders: [{ id: 'stop_time_asc', name: 'Order by stop time ascending' }] }
  }
  s.extra['POST /items'] = (c: { title?: string; category_id?: string; price?: number; currency_id?: string; available_quantity?: number; listing_type_id?: string }) => {
    if (!autorizado()) return error(401, 'unauthorized', 'invalid access token')
    if (!c.title || !c.category_id || !c.price || !c.currency_id || !c.listing_type_id) return error(400, 'validation_error', 'Validation error')
    const id = `MLC${880314064 + articulos.length}`
    const a = { id, title: c.title, status: 'active', price: c.price, currency_id: c.currency_id, available_quantity: c.available_quantity ?? 1 }
    articulos.push(a)
    return { ...a, site_id: 'MLC', seller_id: VENDEDOR, category_id: c.category_id, buying_mode: 'buy_it_now', listing_type_id: c.listing_type_id, permalink: `http://articulo.mercadolibre.cl/MLC-${id.slice(3)}-item-de-prueba-_JM`, tags: ['test_item'] }
  }
  s.extra['GET /orders'] = (_c, ruta) => {
    if (!autorizado()) return error(401, 'unauthorized', 'invalid access token')
    const u = new URL(ruta, 'http://x')
    if (u.pathname.startsWith('/orders/search')) {
      if (u.searchParams.get('seller') !== String(VENDEDOR)) return error(403, 'forbidden', 'caller.id.invalid')
      const est = u.searchParams.get('order.status')?.split(',')
      const lista = pedidos.filter((p) => !est || est.includes(String(p.status)))
      if (u.searchParams.get('sort') === 'date_desc') lista.reverse()
      return { query: null, results: lista, sort: { id: 'date_desc', name: 'Date descending' }, available_sorts: [], filters: [], paging: { total: lista.length, offset: 0, limit: 50 }, display: 'complete' }
    }
    const p = pedidos.find((x) => String(x.id) === u.pathname.split('/')[2])
    return p ?? error(404, 'order_not_found', 'orden no encontrada.')
  }

  return {
    env: { ML_APP_ID: APP_ID, ML_CLIENT_SECRET: SECRETO, ML_REDIRECT_URI: 'https://mi.app/ml/vuelta', ML_PAIS: 'CL', ML_URL: s.url },
    estado,
    articulos,
    vendedor: VENDEDOR,
    /** El vendedor inicia sesión y da permiso: Mercado Libre lo devuelve a redirect_uri con este code. */
    autorizar(irA: string) {
      const q = new URL(irA).searchParams
      if (q.get('client_id') !== APP_ID || q.get('response_type') !== 'code') throw new Error('dirección de autorización mal armada')
      const code = `TG-${randomBytes(12).toString('hex')}-${VENDEDOR}`
      codigos.set(code, { reto: q.get('code_challenge') ?? undefined })
      return { code, state: q.get('state') ?? '' }
    },
    /** Un comprador de prueba compra el artículo y paga. */
    vender(itemId: string, cantidad = 1) {
      const a = articulos.find((x) => x.id === itemId)
      if (!a) throw new Error('no existe ese artículo')
      const id = 2000003508419013 + pedidos.length
      const p = { id, status: 'paid', status_detail: null, date_created: new Date().toISOString(), date_closed: new Date().toISOString(), order_items: [{ item: { id: a.id, title: a.title, variation_id: null, variation_attributes: [] }, quantity: cantidad, unit_price: a.price, currency_id: a.currency_id }], total_amount: a.price * cantidad, currency_id: a.currency_id, buyer: { id: '120506782' }, seller: { id: String(VENDEDOR) }, payments: [{ id: '596707837', transaction_amount: a.price * cantidad, currency_id: a.currency_id, status: 'approved' }], tags: ['paid', 'not_delivered'] }
      pedidos.push(p)
      return p
    },
  }
}
