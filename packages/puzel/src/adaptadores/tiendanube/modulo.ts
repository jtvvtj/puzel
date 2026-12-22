/**
 * Tiendanube / Nuvemshop: conectar tu app a una tienda (instalación con OAuth), leer y crear productos, leer pedidos y
 * recibir sus avisos (webhooks) firmados. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: el
 * secreto de la app y el token de la tienda nunca deben llegar al navegador.
 * Documentación (API 2025-03): https://tiendanube.github.io/api-documentation/intro ·
 * https://tiendanube.github.io/api-documentation/authentication · https://tiendanube.github.io/api-documentation/resources/webhook
 *
 *   1. Instalar: manda a la dueña de la tienda a enlaceInstalar(estado) (guarda `estado` en su sesión). Tiendanube la
 *      devuelve a la URL de redirección de tu app con ?code=…&state=…; revisa que state calce y luego
 *      const t = await cambiarCodigo(code)   → guarda t.token y t.tiendaId (en .env: TIENDANUBE_ACCESS_TOKEN y TIENDANUBE_STORE_ID).
 *   2. Usar: await listarProductos() · await crearProducto({ nombre: 'Polera', precio: '9990', stock: 5 })
 *      await listarPedidos({ estadoPago: 'paid' }) · await consultarPedido(id)
 *   3. Avisos: await registrarAviso('order/paid', 'https://tu.app/api/tiendanube/aviso'); al llegar, con el cuerpo CRUDO:
 *        const a = verificarAviso(cuerpoCrudo, req.headers['x-linkedstore-hmac-sha256'])
 *        if (primeraVez(a.clave)) { const p = await consultarPedido(a.id); … }   // el aviso solo trae el id
 *
 * Claves en .env: TIENDANUBE_APP_ID y TIENDANUBE_CLIENT_SECRET (panel de socios de Tiendanube → tu app),
 * TIENDANUBE_USER_AGENT (nombre de tu app y un correo: Tiendanube lo exige en cada llamada), y TIENDANUBE_ACCESS_TOKEN y
 * TIENDANUBE_STORE_ID (los entrega cambiarCodigo al instalar; el token no vence hasta que desinstalen la app).
 * Límite: 2 llamadas por segundo por tienda, con ráfagas de hasta 40 (429 si te pasas).
 * Pruebas: registrarse como socio es gratis y las tiendas demo de socio son gratis de por vida (no venden de verdad).
 * Revisado 2026-12-21.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.tiendanube.com'
const WEB = 'https://www.tiendanube.com'
const VERSION = '2025-03'
const DONDE = 'tu panel de socio de Tiendanube → Aplicaciones → tu app'

interface Config { api: string; web: string }
function direcciones(env: Env): Config {
  // para probar con un servidor de mentira: solo en este computador
  const local = env.TIENDANUBE_URL?.trim()
  return local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? { api: local, web: local } : { api: API, web: WEB }
}
function clave(nombre: string, env: Env, donde = DONDE): string {
  const v = env[nombre]?.trim()
  if (!v) throw new Error(`Tiendanube: falta ${nombre} en .env (${donde}).`)
  return v
}
const appId = (env: Env) => {
  const v = clave('TIENDANUBE_APP_ID', env)
  if (!/^\d{1,12}$/.test(v)) throw new Error('Tiendanube: TIENDANUBE_APP_ID va con números solamente (el id de tu app).')
  return v
}
const agente = (env: Env) => {
  const v = clave('TIENDANUBE_USER_AGENT', env, 'el nombre de tu app y un correo de contacto, p. ej. «Mi tienda (hola@mitienda.cl)»')
  if (v.length > 200 || !/[@/]/.test(v) || /[\r\n]/.test(v)) throw new Error('Tiendanube: TIENDANUBE_USER_AGENT va con el nombre de tu app y un correo o página de contacto, p. ej. «Mi tienda (hola@mitienda.cl)».')
  return v
}

/** Dirección para instalar tu app en una tienda. `estado` es un valor al azar que guardas para revisar la vuelta (CSRF). */
export function enlaceInstalar(estado: string, env: Env = process.env): string {
  if (typeof estado !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(estado)) throw new Error('Tiendanube: el estado va al azar, de 16 a 128 letras y números (p. ej. randomBytes(16).toString(\'hex\')).')
  return `${direcciones(env).web}/apps/${appId(env)}/authorize?state=${estado}`
}

/** Cambia el código que llega a tu URL de redirección (vence en 5 minutos) por el token de acceso de esa tienda. */
export async function cambiarCodigo(codigo: string, env: Env = process.env): Promise<{ token: string; tiendaId: string; permisos: string[] }> {
  if (typeof codigo !== 'string' || !/^[A-Za-z0-9_.-]{4,256}$/.test(codigo)) throw new Error('Tiendanube: el código de autorización no tiene el formato esperado.')
  const id = appId(env)
  const secreto = clave('TIENDANUBE_CLIENT_SECRET', env)
  const r = await fetch(`${direcciones(env).web}/apps/authorize/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': agente(env) },
    body: JSON.stringify({ client_id: id, client_secret: secreto, grant_type: 'authorization_code', code: codigo }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; user_id?: string | number; scope?: string; error?: string; error_description?: string } | null
  if (r.status === 429) throw new Error('Tiendanube: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (!r.ok || !j || j.error || !j.access_token) throw new Error(`Tiendanube no entregó el token (${r.status}): ${j?.error === 'invalid_grant' ? 'el código ya se usó o venció (dura 5 minutos); instala de nuevo' : j?.error === 'invalid_client' ? 'revisa TIENDANUBE_APP_ID y TIENDANUBE_CLIENT_SECRET' : (j?.error_description ?? j?.error ?? 'respuesta inesperada').slice(0, 200)}.`)
  if (!/^\S{8,256}$/.test(j.access_token) || !/^\d{1,12}$/.test(String(j.user_id ?? ''))) throw new Error('Tiendanube devolvió un token o un id de tienda raro.')
  return { token: j.access_token, tiendaId: String(j.user_id), permisos: String(j.scope ?? '').split(',').filter(Boolean) }
}

interface ErrorTn { code?: number; message?: string; description?: string; error?: string }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const token = clave('TIENDANUBE_ACCESS_TOKEN', env, 'lo entrega cambiarCodigo al instalar tu app en la tienda')
  const tienda = clave('TIENDANUBE_STORE_ID', env, 'lo entrega cambiarCodigo al instalar tu app en la tienda')
  if (!/^\d{1,12}$/.test(tienda)) throw new Error('Tiendanube: TIENDANUBE_STORE_ID va con números solamente.')
  const r = await fetch(`${direcciones(env).api}/${VERSION}/${tienda}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, 'user-agent': agente(env), ...(cuerpo === undefined ? {} : { 'content-type': 'application/json; charset=utf-8' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorTn) | null
  const codigo = j && !Array.isArray(j) && typeof j.code === 'number' && typeof j.message === 'string' ? j.code : r.ok ? undefined : r.status
  if (codigo === 429) throw new Error('Tiendanube: demasiadas llamadas seguidas (429; el límite es 2 por segundo por tienda). Espera un momento y vuelve a intentar.')
  if (codigo === 401) throw new Error('Tiendanube no aceptó TIENDANUBE_ACCESS_TOKEN (401): la app se desinstaló o el token cambió. Instálala de nuevo y guarda el token nuevo.')
  if (codigo === 402) throw new Error('Tiendanube: la tienda o tu app tienen un pago pendiente (402); la API queda cerrada hasta que se pague.')
  if (codigo === 403) throw new Error('Tiendanube: tu app no tiene permiso para eso (403). Pide el permiso (scope) que falta en tu panel de socio y reinstala la app.')
  if (codigo === 404) throw new Error('Tiendanube: no encontró eso (404). Revisa el id y TIENDANUBE_STORE_ID.')
  if (codigo !== undefined || !j) {
    const detalle = j?.description ?? j?.message ?? j?.error ?? (j ? JSON.stringify(j).slice(0, 300) : 'respuesta inesperada')
    throw new Error(`Tiendanube respondió con un problema (${codigo ?? r.status}): ${String(detalle).slice(0, 300)}`)
  }
  return j
}

const pagina = (o: { pagina?: number; porPagina?: number }) => {
  const p = o.pagina ?? 1
  const n = o.porPagina ?? 30
  if (!Number.isSafeInteger(p) || p < 1 || p > 10_000 || !Number.isSafeInteger(n) || n < 1 || n > 200) throw new Error('Tiendanube: la página va desde 1 y porPagina de 1 a 200.')
  return { page: String(p), per_page: String(n) }
}
const idNumero = (id: unknown, que: string) => {
  if (!(typeof id === 'number' && Number.isSafeInteger(id) && id > 0) && !(typeof id === 'string' && /^\d{1,20}$/.test(id))) throw new Error(`Tiendanube: el id ${que} va con números solamente.`)
  return String(id)
}
/** Los nombres de Tiendanube vienen por idioma ({ es, pt, en }): toma el primero que haya. */
const texto = (v: unknown): string => (typeof v === 'string' ? v : v && typeof v === 'object' ? String(Object.values(v as Record<string, unknown>).find((x) => typeof x === 'string' && x) ?? '') : '')

export interface Producto { id: number; nombre: string; publicado: boolean; variantes: { id: number; precio: string; stock: number | null; sku: string | null }[] }
type ProductoTn = { id: number; name: unknown; published?: boolean; variants?: { id: number; price: string; stock: number | null; sku?: string | null }[] }
const producto = (p: ProductoTn): Producto => ({ id: p.id, nombre: texto(p.name), publicado: p.published !== false, variantes: (p.variants ?? []).map((v) => ({ id: v.id, precio: String(v.price), stock: v.stock ?? null, sku: v.sku ?? null })) })

/** Lista los productos de la tienda (30 por página; hasta 200 con porPagina). */
export async function listarProductos(o: { pagina?: number; porPagina?: number } = {}, env: Env = process.env): Promise<Producto[]> {
  const r = await llamar<ProductoTn[]>('GET', `/products?${new URLSearchParams(pagina(o))}`, undefined, env)
  if (!Array.isArray(r)) throw new Error('Tiendanube devolvió algo que no es una lista de productos.')
  return r.map(producto)
}

export interface NuevoProducto {
  nombre: string
  /** Precio como texto con punto decimal: «9990» o «25.50», en la moneda de la tienda. */
  precio: string
  /** Unidades en stock. Sin esto, stock ilimitado. */
  stock?: number
  /** Tu código de producto. */
  sku?: string
  /** Descripción (HTML simple). */
  descripcion?: string
}
/** Crea un producto con una variante (precio y stock). */
export async function crearProducto(p: NuevoProducto, env: Env = process.env): Promise<Producto> {
  if (typeof p.nombre !== 'string' || !p.nombre.trim() || p.nombre.length > 255) throw new Error('Tiendanube: el producto necesita nombre (hasta 255 caracteres).')
  if (typeof p.precio !== 'string' || !/^\d{1,12}(\.\d{1,2})?$/.test(p.precio)) throw new Error('Tiendanube: el precio va como texto con punto decimal y hasta 2 decimales («9990» o «25.50»).')
  if (p.stock !== undefined && (!Number.isSafeInteger(p.stock) || p.stock < 0)) throw new Error('Tiendanube: el stock va entero, desde 0.')
  if (p.sku !== undefined && (typeof p.sku !== 'string' || !/^[\x21-\x7e]{1,64}$/.test(p.sku))) throw new Error('Tiendanube: el sku va sin espacios, hasta 64 caracteres.')
  if (p.descripcion !== undefined && (typeof p.descripcion !== 'string' || p.descripcion.length > 20_000)) throw new Error('Tiendanube: la descripción es demasiado larga.')
  const r = await llamar<ProductoTn>('POST', '/products', {
    name: p.nombre.trim(),
    ...(p.descripcion !== undefined ? { description: p.descripcion } : {}),
    variants: [{ price: p.precio, ...(p.stock !== undefined ? { stock_management: true, stock: p.stock } : { stock_management: false }), ...(p.sku ? { sku: p.sku } : {}) }],
  }, env)
  if (!r || typeof r.id !== 'number') throw new Error('Tiendanube no devolvió el producto creado.')
  return producto(r)
}

export interface Pedido {
  id: number
  /** El número que ven la tienda y la persona (desde 100). */
  numero: number
  /** open · closed · cancelled */
  estado: string
  /** authorized · pending · paid · partially_paid · abandoned · refunded · partially_refunded · voided */
  estadoPago: string
  /** true solo si payment_status es paid. */
  pagado: boolean
  total: string
  moneda: string
  correo?: string
  creado: string
}
type PedidoTn = { id: number; number: number; status: string; payment_status: string; total: string; currency: string; contact_email?: string; created_at: string }
const pedido = (p: PedidoTn): Pedido => ({ id: p.id, numero: p.number, estado: p.status, estadoPago: p.payment_status, pagado: p.payment_status === 'paid', total: String(p.total), moneda: p.currency, correo: p.contact_email, creado: p.created_at })
const ESTADOS_PAGO = ['any', 'pending', 'authorized', 'paid', 'abandoned', 'refunded', 'voided'] as const

/** Lista pedidos (los más nuevos primero, 30 por página). Filtra por estado de pago y fecha si quieres. */
export async function listarPedidos(o: { estadoPago?: (typeof ESTADOS_PAGO)[number]; desde?: Date; pagina?: number; porPagina?: number } = {}, env: Env = process.env): Promise<Pedido[]> {
  if (o.estadoPago !== undefined && !ESTADOS_PAGO.includes(o.estadoPago)) throw new Error(`Tiendanube: estadoPago va ${ESTADOS_PAGO.join(', ')}.`)
  if (o.desde !== undefined && (!(o.desde instanceof Date) || Number.isNaN(o.desde.getTime()))) throw new Error('Tiendanube: desde tiene que ser una fecha.')
  const q = new URLSearchParams(pagina(o))
  if (o.estadoPago) q.set('payment_status', o.estadoPago)
  if (o.desde) q.set('created_at_min', o.desde.toISOString())
  const r = await llamar<PedidoTn[]>('GET', `/orders?${q}`, undefined, env)
  if (!Array.isArray(r)) throw new Error('Tiendanube devolvió algo que no es una lista de pedidos.')
  return r.map(pedido)
}

/** Pide un pedido por su id (el que trae el aviso, no el número que ve la persona). */
export async function consultarPedido(id: number | string, env: Env = process.env): Promise<Pedido> {
  const r = await llamar<PedidoTn>('GET', `/orders/${idNumero(id, 'del pedido')}`, undefined, env)
  if (!r || String(r.id) !== String(id)) throw new Error('Tiendanube devolvió otro pedido.')
  return pedido(r)
}

const EVENTO = /^[a-z_]+\/[a-z_]+$/
/** Registra un aviso (webhook) para un evento (order/paid, order/created, product/updated…) en una dirección https tuya. */
export async function registrarAviso(evento: string, url: string, env: Env = process.env): Promise<{ id: number; evento: string; url: string }> {
  if (typeof evento !== 'string' || !EVENTO.test(evento)) throw new Error('Tiendanube: el evento va como «recurso/acción», p. ej. order/paid o product/created.')
  if (typeof url !== 'string' || !/^https:\/\/\S+$/.test(url) || url.length > 1000 || /^https:\/\/(localhost|127\.|[^/]*(tiendanube|nuvemshop))/i.test(url)) throw new Error('Tiendanube: la dirección del aviso tiene que ser https y pública (no se permite localhost ni dominios de Tiendanube).')
  const r = await llamar<{ id: number; event: string; url: string }>('POST', '/webhooks', { event: evento, url }, env)
  if (!r || typeof r.id !== 'number') throw new Error('Tiendanube no devolvió el aviso creado.')
  return { id: r.id, evento: r.event, url: r.url }
}

export interface Aviso {
  /** p. ej. order/paid, product/created, app/uninstalled */
  evento: string
  tiendaId: string
  /** id del recurso (pedido, producto…). El aviso no trae más: pide el recurso con su función. */
  id?: string
  /** evento + tienda + id: el mismo aviso puede llegar más de una vez; guárdala para no aplicarlo dos veces. */
  clave: string
  datos: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de Tiendanube: la cabecera x-linkedstore-hmac-sha256 es el HMAC-SHA256 (hexadecimal) del
 * cuerpo crudo con TIENDANUBE_CLIENT_SECRET; se compara en tiempo constante. Si TIENDANUBE_STORE_ID está puesta, el aviso
 * tiene que ser de esa tienda. Si algo falla, lanza error: responde 400 y no hagas nada.
 */
export function verificarAviso(crudo: string | Uint8Array, firma: string | string[] | null | undefined, env: Env = process.env): Aviso {
  const secreto = clave('TIENDANUBE_CLIENT_SECRET', env)
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  if (!cuerpo.length || cuerpo.length > 1_000_000) throw new Error('Tiendanube: el aviso viene vacío o es demasiado grande.')
  const recibida = String((Array.isArray(firma) ? firma[0] : firma) ?? '').trim()
  const esperada = createHmac('sha256', secreto).update(cuerpo).digest()
  if (!/^[a-f0-9]{64}$/i.test(recibida) || !timingSafeEqual(Buffer.from(recibida, 'hex'), esperada)) throw new Error('Tiendanube: la firma del aviso no calza (revisa TIENDANUBE_CLIENT_SECRET y que uses el cuerpo crudo).')
  let d: Record<string, unknown>
  try {
    d = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Tiendanube: el aviso no es JSON.')
  }
  if (!d || typeof d !== 'object' || Array.isArray(d) || typeof d.event !== 'string' || !EVENTO.test(d.event) || !/^\d{1,12}$/.test(String(d.store_id ?? ''))) throw new Error('Tiendanube: el aviso no tiene la forma esperada.')
  const tienda = String(d.store_id)
  const mia = env.TIENDANUBE_STORE_ID?.trim()
  if (mia && tienda !== mia) throw new Error(`Tiendanube: el aviso es de otra tienda (${tienda}). Se ignora.`)
  const id = typeof d.id === 'number' || (typeof d.id === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(d.id)) ? String(d.id) : undefined
  return { evento: d.event, tiendaId: tienda, id, clave: `${d.event}:${tienda}:${id ?? ''}`, datos: d }
}

/**
 * Tiendanube puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 * Para eventos que se repiten de verdad (order/updated), no lo uses: vuelve a pedir el pedido cada vez.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
