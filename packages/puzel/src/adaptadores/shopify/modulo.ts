/**
 * Productos y pedidos de una tienda Shopify, con la GraphQL Admin API. Lo agregó Puzel desde la Tienda de conexiones.
 * Documentación: https://shopify.dev/docs/api/admin-graphql · https://shopify.dev/docs/apps/build/webhooks · Va en el
 * servidor de tu app: el secreto nunca debe llegar al navegador.
 *
 *   const { productos } = await listarProductos({ cantidad: 10 })
 *   const p = await crearProducto({ titulo: 'Polera azul', estado: 'DRAFT' })
 *   const { pedidos } = await listarPedidos({ cantidad: 5 })
 *   Avisos (webhooks), con el cuerpo CRUDO: const a = verificarAviso(cuerpoCrudo, req.headers); if (primeraVez(a.id)) …
 *
 * Probar gratis: crea una tienda de desarrollo en el Dev Dashboard de Shopify (Stores → Create store → Dev) o con
 * «shopify store create dev». No hace cobros reales, no se puede pasar a tienda real y hay hasta 250 por organización
 * (https://shopify.dev/docs/apps/build/dev-dashboard/development-stores). Ahí mismo crea una app, dale permisos
 * (read_products, write_products, read_orders) e instálala en esa tienda.
 * Claves en .env: SHOPIFY_TIENDA (lo que va antes de .myshopify.com), SHOPIFY_CLIENT_ID y SHOPIFY_CLIENT_SECRET (Dev
 * Dashboard → tu app → Settings). Con ellas el módulo pide solo el token de la app (dura 24 horas y se renueva solo;
 * funciona cuando la app y la tienda son de la misma organización). Si ya tienes un token de una app antigua (shpat_…),
 * ponlo en SHOPIFY_ACCESS_TOKEN y se usa ese. El mismo SHOPIFY_CLIENT_SECRET firma los avisos.
 * Límite: la API cobra «puntos» por consulta (el ejemplo oficial muestra 2000 de máximo y 100 de recuperación); al pasarse
 * responde THROTTLED. Revisado 2026-12-21. Versión de la API: SHOPIFY_API_VERSION (por defecto 2026-10).
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const VERSION = '2026-10'
const DONDE = 'en el Dev Dashboard de Shopify, en tu app → Settings'

export interface ConfigShopify { tienda: string; base: string; version: string }
export function configShopify(env: Env = process.env): ConfigShopify {
  const crudo = env.SHOPIFY_TIENDA?.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.myshopify\.com\/?$/, '')
  if (!crudo) throw new Error('Shopify: falta SHOPIFY_TIENDA en .env (lo que va antes de .myshopify.com en la dirección de tu tienda).')
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(crudo)) throw new Error('Shopify: SHOPIFY_TIENDA va solo con el nombre de la tienda (lo que va antes de .myshopify.com), sin espacios.')
  const version = env.SHOPIFY_API_VERSION?.trim() || VERSION
  if (!/^\d{4}-(01|04|07|10)$/.test(version)) throw new Error('Shopify: SHOPIFY_API_VERSION va como 2026-10 (año y mes de la versión).')
  // para probar con un servidor de mentira: solo en este computador
  const local = env.SHOPIFY_URL?.trim()
  const base = local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : `https://${crudo}.myshopify.com`
  return { tienda: crudo, base, version }
}

const tokens = new Map<string, { token: string; hasta: number }>()
/** El token de la app: SHOPIFY_ACCESS_TOKEN si está; si no, lo pide con el client credentials grant y lo guarda 24 horas. */
async function token(c: ConfigShopify, env: Env): Promise<string> {
  const fijo = env.SHOPIFY_ACCESS_TOKEN?.trim()
  if (fijo) return fijo
  const id = env.SHOPIFY_CLIENT_ID?.trim()
  const secreto = env.SHOPIFY_CLIENT_SECRET?.trim()
  if (!id || !secreto) throw new Error(`Shopify: faltan SHOPIFY_CLIENT_ID y SHOPIFY_CLIENT_SECRET en .env (${DONDE}).`)
  const k = `${c.base}|${id}`
  const guardado = tokens.get(k)
  if (guardado && guardado.hasta > Date.now() + 60_000) return guardado.token
  const r = await fetch(`${c.base}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secreto }).toString(),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string; error_description?: string } | null
  if (r.status === 429) throw new Error('Shopify: demasiadas llamadas seguidas. Espera un momento y prueba de nuevo.')
  if (!r.ok || !j?.access_token) {
    const detalle = j?.error === 'shop_not_permitted' ? 'la app y la tienda tienen que ser de la misma organización del Dev Dashboard, y la app tiene que estar instalada en la tienda' : (j?.error_description ?? j?.error ?? 'respuesta inesperada')
    throw new Error(`Shopify no entregó el token de la app (${r.status}): ${detalle}. Revisa SHOPIFY_CLIENT_ID y SHOPIFY_CLIENT_SECRET (${DONDE}).`)
  }
  tokens.set(k, { token: j.access_token, hasta: Date.now() + (Number(j.expires_in) || 86_399) * 1000 })
  return j.access_token
}

interface RespuestaGraphql<T> { data?: T; errors?: { message?: string; extensions?: { code?: string } }[] }
/** Consulta GraphQL a la Admin API (para lo que no traen las funciones de abajo). */
export async function consultaShopify<T = unknown>(query: string, variables: Record<string, unknown> = {}, env: Env = process.env): Promise<T> {
  if (!query.trim() || query.length > 50_000) throw new Error('Shopify: la consulta está vacía o es demasiado larga.')
  const c = configShopify(env)
  const tk = await token(c, env)
  const r = await fetch(`${c.base}/admin/api/${c.version}/graphql.json`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-shopify-access-token': tk },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as RespuestaGraphql<T> | null
  if (r.status === 401 || r.status === 403) {
    tokens.clear()
    throw new Error(`Shopify no aceptó el token (${r.status}): revisa las claves y que la app tenga los permisos (read_products, write_products, read_orders) ${DONDE}.`)
  }
  if (r.status === 429 || j?.errors?.some((e) => e.extensions?.code === 'THROTTLED')) throw new Error('Shopify: llegaste al límite de consultas (puntos por segundo). Espera unos segundos y prueba de nuevo.')
  if (!r.ok || !j) throw new Error(`Shopify respondió con un problema (${r.status}): respuesta inesperada`)
  if (j.errors?.length) {
    if (j.errors.some((e) => e.extensions?.code === 'ACCESS_DENIED')) throw new Error(`Shopify: a tu app le falta un permiso para esto (agrégalo ${DONDE} y vuelve a instalarla).`)
    throw new Error(`Shopify respondió con un problema: ${j.errors.map((e) => e.message ?? '').join(' · ').slice(0, 500)}`)
  }
  if (!j.data) throw new Error('Shopify respondió sin datos.')
  return j.data
}

export interface Pagina { cantidad?: number; buscar?: string; despuesDe?: string }
function pagina(p: Pagina) {
  const cantidad = p.cantidad ?? 10
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100) throw new Error('Shopify: la cantidad va entera, entre 1 y 100.')
  if (p.buscar !== undefined && p.buscar.length > 300) throw new Error('Shopify: la búsqueda tiene hasta 300 caracteres.')
  if (p.despuesDe !== undefined && (!p.despuesDe || p.despuesDe.length > 1000)) throw new Error('Shopify: el cursor de la página siguiente no es válido.')
  return { first: cantidad, query: p.buscar ?? null, after: p.despuesDe ?? null }
}
interface Dinero { amount: string; currencyCode: string }
const dinero = (d: Dinero | null | undefined) => (d ? { monto: d.amount, moneda: d.currencyCode } : null)

export interface Producto { id: string; titulo: string; handle: string; estado: string; inventario: number | null; precioDesde: { monto: string; moneda: string } | null }
/** Lista productos. `buscar` usa la búsqueda de Shopify (p. ej. «status:active»). `siguiente` = cursor para la otra página. */
export async function listarProductos(p: Pagina = {}, env: Env = process.env): Promise<{ productos: Producto[]; siguiente: string | null }> {
  const d = await consultaShopify<{ products: { nodes: { id: string; title: string; handle: string; status: string; totalInventory: number | null; priceRangeV2?: { minVariantPrice?: Dinero } }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } }>(
    'query Productos($first: Int!, $after: String, $query: String) { products(first: $first, after: $after, query: $query) { nodes { id title handle status totalInventory priceRangeV2 { minVariantPrice { amount currencyCode } } } pageInfo { hasNextPage endCursor } } }',
    pagina(p),
    env,
  )
  return {
    productos: d.products.nodes.map((x) => ({ id: x.id, titulo: x.title, handle: x.handle, estado: x.status, inventario: x.totalInventory, precioDesde: dinero(x.priceRangeV2?.minVariantPrice) })),
    siguiente: d.products.pageInfo.hasNextPage ? d.products.pageInfo.endCursor : null,
  }
}

export interface NuevoProducto { titulo: string; descripcionHtml?: string; proveedor?: string; tipo?: string; estado?: 'DRAFT' | 'ACTIVE' }
/**
 * Crea un producto (por defecto como borrador, DRAFT). Shopify lo crea con una variante sin precio y sin publicar:
 * el precio y la publicación se ponen en el panel de la tienda (por la API se puede, pero este módulo no lo trae).
 */
export async function crearProducto(p: NuevoProducto, env: Env = process.env): Promise<{ id: string; titulo: string; estado: string }> {
  if (!p.titulo?.trim() || p.titulo.length > 255) throw new Error('Shopify: el producto necesita título (hasta 255 caracteres).')
  if (p.descripcionHtml !== undefined && p.descripcionHtml.length > 50_000) throw new Error('Shopify: la descripción es demasiado larga.')
  if (p.estado !== undefined && p.estado !== 'DRAFT' && p.estado !== 'ACTIVE') throw new Error('Shopify: el estado va DRAFT (borrador) o ACTIVE (activo).')
  const producto: Record<string, string> = { title: p.titulo.trim(), status: p.estado ?? 'DRAFT' }
  if (p.descripcionHtml) producto.descriptionHtml = p.descripcionHtml
  if (p.proveedor) producto.vendor = p.proveedor.slice(0, 255)
  if (p.tipo) producto.productType = p.tipo.slice(0, 255)
  const d = await consultaShopify<{ productCreate: { product: { id: string; title: string; status: string } | null; userErrors: { field?: string[] | null; message: string }[] } }>(
    'mutation CrearProducto($product: ProductCreateInput!) { productCreate(product: $product) { product { id title status } userErrors { field message } } }',
    { product: producto },
    env,
  )
  const errores = d.productCreate.userErrors
  if (errores.length || !d.productCreate.product) throw new Error(`Shopify no creó el producto: ${errores.map((e) => e.message).join(' · ') || 'respuesta inesperada'}`)
  const x = d.productCreate.product
  return { id: x.id, titulo: x.title, estado: x.status }
}

export interface Pedido { id: string; nombre: string; creado: string; estadoPago: string; estadoEnvio: string; total: { monto: string; moneda: string } | null; correo: string | null }
/** Lista pedidos, del más nuevo al más viejo. Pide el permiso read_orders. */
export async function listarPedidos(p: Pagina = {}, env: Env = process.env): Promise<{ pedidos: Pedido[]; siguiente: string | null }> {
  const d = await consultaShopify<{ orders: { nodes: { id: string; name: string; createdAt: string; displayFinancialStatus: string; displayFulfillmentStatus: string; totalPriceSet?: { shopMoney?: Dinero }; email: string | null }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } }>(
    'query Pedidos($first: Int!, $after: String, $query: String) { orders(first: $first, after: $after, query: $query, sortKey: PROCESSED_AT, reverse: true) { nodes { id name createdAt displayFinancialStatus displayFulfillmentStatus totalPriceSet { shopMoney { amount currencyCode } } email } pageInfo { hasNextPage endCursor } } }',
    pagina(p),
    env,
  )
  return {
    pedidos: d.orders.nodes.map((x) => ({ id: x.id, nombre: x.name, creado: x.createdAt, estadoPago: x.displayFinancialStatus, estadoEnvio: x.displayFulfillmentStatus, total: dinero(x.totalPriceSet?.shopMoney), correo: x.email })),
    siguiente: d.orders.pageInfo.hasNextPage ? d.orders.pageInfo.endCursor : null,
  }
}

export interface Aviso {
  /** X-Shopify-Webhook-Id: igual en los reintentos; úsalo para no procesar dos veces. */
  id: string | null
  /** X-Shopify-Topic, p. ej. orders/create */
  tema: string | null
  /** X-Shopify-Shop-Domain */
  tienda: string | null
  datos: Record<string, unknown>
}
type Cabeceras = Record<string, string | string[] | undefined> | Headers
const leer = (h: Cabeceras, ...nombres: string[]) => {
  for (const n of nombres) {
    const v = h instanceof Headers ? h.get(n) : (h[n] ?? h[n.toLowerCase()])
    const s = Array.isArray(v) ? v[0] : v
    if (s) return s
  }
  return null
}
/**
 * Revisa que el aviso venga de Shopify: HMAC-SHA256 del cuerpo crudo con SHOPIFY_CLIENT_SECRET, en base64, comparado en
 * tiempo constante con X-Shopify-Hmac-Sha256. Si falla, lanza error: responde 401. Responde 200 rápido (Shopify espera
 * 5 segundos como máximo) y haz el trabajo después.
 */
export function verificarAviso(crudo: string | Uint8Array, cabeceras: Cabeceras, env: Env = process.env): Aviso {
  const secreto = env.SHOPIFY_CLIENT_SECRET?.trim()
  if (!secreto) throw new Error(`Shopify: falta SHOPIFY_CLIENT_SECRET en .env para revisar los avisos (${DONDE}).`)
  const firma = leer(cabeceras, 'x-shopify-hmac-sha256', 'shopify-hmac-sha256')
  if (!firma || !/^[A-Za-z0-9+/]{43}=$/.test(firma.trim())) throw new Error('Shopify: el aviso no trae una firma X-Shopify-Hmac-Sha256 válida.')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  const esperada = createHmac('sha256', secreto).update(cuerpo).digest()
  if (!timingSafeEqual(Buffer.from(firma.trim(), 'base64'), esperada)) throw new Error('Shopify: la firma del aviso no calza (revisa SHOPIFY_CLIENT_SECRET y que uses el cuerpo crudo).')
  let datos: unknown
  try {
    datos = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Shopify: el aviso no es JSON.')
  }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('Shopify: el aviso no es un objeto JSON.')
  return { id: leer(cabeceras, 'x-shopify-webhook-id', 'shopify-webhook-id'), tema: leer(cabeceras, 'x-shopify-topic', 'shopify-topic'), tienda: leer(cabeceras, 'x-shopify-shop-domain', 'shopify-shop-domain'), datos: datos as Record<string, unknown> }
}

/**
 * Shopify reintenta los avisos (8 veces en 4 horas) con el mismo id. primeraVez(id) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda el id ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(id: string | null, guardar: Map<string, number> = vistos): boolean {
  if (!id) return true
  if (guardar.has(id)) return false
  guardar.set(id, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
