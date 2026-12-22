/**
 * Vender en Mercado Libre desde tu app: conectar la cuenta del vendedor (OAuth), renovar el permiso, ver y publicar
 * artículos, y leer pedidos. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app.
 * Documentación: https://developers.mercadolibre.com.ar/es_ar/autenticacion-y-autorizacion ·
 * https://developers.mercadolibre.com.ar/es_ar/publica-productos · https://developers.mercadolibre.com.ar/es_ar/gestiona-ventas
 *
 *   1. const a = urlAutorizacion()            → guarda a.estado (y a.verificador) en la sesión y manda al vendedor a a.irA
 *   2. en ML_REDIRECT_URI: si estadoCalza(guardado, query.state) → const t = await canjearCodigo(query.code, a.verificador)
 *      guarda t.refresco y t.usuario en tu base de datos (NO en .env: cambia cada vez).
 *   3. cuando t.venceEn pase: const t2 = await renovarToken(t.refresco) — el refresco sirve UNA vez; guarda el nuevo.
 *   4. await listarArticulos(t.acceso, t.usuario) · await publicarArticulo(t.acceso, {...}) · await leerPedidos(t.acceso, t.usuario)
 *
 * NO HAY AMBIENTE DE PRUEBAS: todo pasa en Mercado Libre de verdad. Para probar se usan usuarios de prueba
 * (crearUsuarioPrueba: hasta 10 por cuenta, se borran tras 60 días sin uso) que solo compran y venden artículos de
 * prueba entre ellos (https://developers.mercadolibre.com.ar/es_ar/realiza-pruebas). Revisado 2026-12-21.
 * Por eso publicarArticulo exige el título «Item de Prueba - Por favor, NO OFERTAR» mientras ML_AMBIENTE no diga
 * «produccion». Las cuentas personales no se usan para probar.
 *
 * Claves en .env: ML_APP_ID (el APP ID / client_id), ML_CLIENT_SECRET (la Secret Key), ML_REDIRECT_URI (exactamente la
 * que registraste en la app, sin partes variables), ML_PAIS (AR, BR, CL, CO, MX, PE o UY; por defecto CL),
 * ML_PKCE=si si activaste PKCE en tu app, y ML_AMBIENTE=produccion para publicar artículos de verdad.
 * Costo: la API no cobra; Mercado Libre cobra sus comisiones por cada venta. Si llamas demasiado responde 429.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.mercadolibre.com'
/** Dónde inicia sesión el vendedor, según su país. */
const AUTORIZAR: Record<string, string> = {
  AR: 'https://auth.mercadolibre.com.ar',
  BR: 'https://auth.mercadolivre.com.br',
  CL: 'https://auth.mercadolibre.cl',
  CO: 'https://auth.mercadolibre.com.co',
  MX: 'https://auth.mercadolibre.com.mx',
  PE: 'https://auth.mercadolibre.com.pe',
  UY: 'https://auth.mercadolibre.com.uy',
}
const SITIOS: Record<string, string> = { AR: 'MLA', BR: 'MLB', CL: 'MLC', CO: 'MCO', MX: 'MLM', PE: 'MPE', UY: 'MLU' }
export const TITULO_PRUEBA = 'Item de Prueba - Por favor, NO OFERTAR'

/** App, país, dirección y ambiente que se usan (ML_URL solo sirve en este computador y nunca en producción). */
export function configMl(env: Env = process.env) {
  const produccion = env.ML_AMBIENTE?.trim() === 'produccion'
  const pais = (env.ML_PAIS?.trim().toUpperCase() || 'CL')
  if (!AUTORIZAR[pais]) throw new Error(`Mercado Libre: ML_PAIS tiene que ser uno de ${Object.keys(AUTORIZAR).join(', ')}.`)
  const local = env.ML_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { appId: env.ML_APP_ID?.trim() ?? '', secreto: env.ML_CLIENT_SECRET?.trim() ?? '', redirect: env.ML_REDIRECT_URI?.trim() ?? '', pais, sitio: SITIOS[pais]!, url, produccion, pkce: env.ML_PKCE?.trim() === 'si' }
}
function app(env: Env) {
  const c = configMl(env)
  if (!c.appId || !c.secreto) throw new Error('Mercado Libre: faltan ML_APP_ID y ML_CLIENT_SECRET en .env (se ven en developers.mercadolibre → Mis aplicaciones → tu app).')
  if (!/^https:\/\/\S+$/.test(c.redirect)) throw new Error('Mercado Libre: falta ML_REDIRECT_URI en .env: la dirección https exacta que registraste en tu app.')
  return c
}

interface ErrorMl { message?: string; error?: string; error_description?: string; status?: number }
async function pedir<T>(metodo: string, ruta: string, o: { token?: string; json?: unknown; form?: URLSearchParams }, env: Env): Promise<T> {
  const c = configMl(env)
  if (o.token !== undefined && !/^[A-Za-z0-9_-]{10,200}$/.test(o.token)) throw new Error('Mercado Libre: el token de acceso no tiene el formato esperado (falta conectar la cuenta).')
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: {
      accept: 'application/json',
      ...(o.token ? { authorization: `Bearer ${o.token}` } : {}),
      ...(o.form ? { 'content-type': 'application/x-www-form-urlencoded' } : o.json !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(o.form ? { body: o.form.toString() } : o.json !== undefined ? { body: JSON.stringify(o.json) } : {}),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorMl) | null
  // los errores vienen como { message, error, status, cause } (OAuth: { error, error_description, status })
  const estado = typeof j?.status === 'number' && typeof j?.error === 'string' ? j.status : r.status
  const que = j?.error_description ?? j?.message ?? 'respuesta inesperada'
  if (estado === 429 || j?.error === 'local_rate_limited') throw new Error('Mercado Libre: demasiadas llamadas seguidas (429). Espera unos segundos y vuelve a intentar.')
  if (j?.error === 'invalid_grant') throw new Error('Mercado Libre: el código o el refresco ya se usó, venció o el vendedor quitó el permiso. Pídele que conecte su cuenta otra vez.')
  if (j?.error === 'invalid_client') throw new Error('Mercado Libre no reconoce ML_APP_ID o ML_CLIENT_SECRET: revísalos en tu app.')
  if (estado === 401) throw new Error('Mercado Libre: el token de acceso venció o no sirve. Renuévalo con renovarToken(refresco).')
  if (estado === 403) throw new Error(`Mercado Libre no deja hacer eso con esta cuenta (403): ${que}. Revisa los permisos de tu app y que el token sea del vendedor.`)
  if (!r.ok || !j || estado >= 400) throw new Error(`Mercado Libre respondió con un problema (${estado}): ${que}`)
  return j
}

const b64url = (b: Buffer) => b.toString('base64url')
/**
 * La dirección donde el vendedor da permiso a tu app. Guarda `estado` (y `verificador` si usas PKCE) en su sesión: al
 * volver, compara el state con estadoCalza (Mercado Libre no lo revisa por ti).
 */
export function urlAutorizacion(o: { permisos?: string[] } = {}, env: Env = process.env): { irA: string; estado: string; verificador?: string } {
  const c = app(env)
  const estado = b64url(randomBytes(24))
  const q = new URLSearchParams({ response_type: 'code', client_id: c.appId, redirect_uri: c.redirect, state: estado })
  let verificador: string | undefined
  if (c.pkce) {
    verificador = b64url(randomBytes(48))
    q.set('code_challenge', b64url(createHash('sha256').update(verificador).digest()))
    q.set('code_challenge_method', 'S256')
  }
  if (o.permisos?.length) {
    if (!o.permisos.every((p) => /^[a-z_]{1,40}$/.test(p))) throw new Error('Mercado Libre: los permisos van en minúsculas, como offline_access, read o write.')
    q.set('scope', o.permisos.join(' '))
  }
  return { irA: `${AUTORIZAR[c.pais]}/authorization?${q}`, estado, ...(verificador ? { verificador } : {}) }
}
/** Compara el state guardado con el que volvió, en tiempo constante. */
export function estadoCalza(guardado: string | undefined | null, recibido: string | undefined | null): boolean {
  if (!guardado || !recibido) return false
  const a = Buffer.from(guardado)
  const b = Buffer.from(recibido)
  return a.length === b.length && timingSafeEqual(a, b)
}

export interface Tokens { acceso: string; refresco: string; usuario: number; venceEn: number; permisos: string }
const tokens = (j: { access_token: string; refresh_token?: string; user_id: number; expires_in: number; scope?: string }): Tokens => ({
  acceso: j.access_token,
  refresco: j.refresh_token ?? '',
  usuario: j.user_id,
  // vence a las 6 horas; se renueva un minuto antes
  venceEn: Date.now() + (j.expires_in - 60) * 1000,
  permisos: j.scope ?? '',
})
/** Cambia el `code` que trae el vendedor al volver por sus tokens. Sin «offline_access» no viene refresco. */
export async function canjearCodigo(codigo: string, verificador?: string, env: Env = process.env): Promise<Tokens> {
  const c = app(env)
  if (!/^[A-Za-z0-9_-]{5,200}$/.test(codigo ?? '')) throw new Error('Mercado Libre: el código que volvió no tiene el formato esperado.')
  const form = new URLSearchParams({ grant_type: 'authorization_code', client_id: c.appId, client_secret: c.secreto, code: codigo, redirect_uri: c.redirect })
  if (c.pkce) {
    if (!verificador) throw new Error('Mercado Libre: con ML_PKCE=si hace falta el verificador que guardaste al llamar a urlAutorizacion.')
    form.set('code_verifier', verificador)
  }
  return tokens(await pedir('POST', '/oauth/token', { form }, env))
}
/** Pide un token de acceso nuevo. El refresco es de UN solo uso: guarda el nuevo que viene en la respuesta. */
export async function renovarToken(refresco: string, env: Env = process.env): Promise<Tokens> {
  const c = app(env)
  if (!/^[A-Za-z0-9_-]{5,200}$/.test(refresco ?? '')) throw new Error('Mercado Libre: falta el refresco guardado (conecta la cuenta otra vez).')
  return tokens(await pedir('POST', '/oauth/token', { form: new URLSearchParams({ grant_type: 'refresh_token', client_id: c.appId, client_secret: c.secreto, refresh_token: refresco }) }, env))
}

/** Crea un usuario de prueba del país de ML_PAIS. Guarda lo que devuelve: no hay forma de volver a verlo. */
export async function crearUsuarioPrueba(token: string, env: Env = process.env): Promise<{ id: number; apodo: string; clave: string }> {
  const j = await pedir<{ id: number; nickname: string; password: string }>('POST', '/users/test_user', { token, json: { site_id: configMl(env).sitio } }, env)
  return { id: j.id, apodo: j.nickname, clave: j.password }
}

const usuarioValido = (u: number | string) => {
  if (!/^\d{1,15}$/.test(String(u))) throw new Error('Mercado Libre: el id del vendedor va solo con dígitos.')
  return String(u)
}
/** Los ids de los artículos del vendedor (de 50 en 50; máximo 100 por página). */
export async function listarArticulos(token: string, usuario: number | string, o: { estado?: 'active' | 'paused' | 'closed'; desde?: number; cuantos?: number } = {}, env: Env = process.env): Promise<{ ids: string[]; total: number }> {
  const q = new URLSearchParams({ offset: String(Math.max(0, Math.floor(o.desde ?? 0))), limit: String(Math.min(100, Math.max(1, Math.floor(o.cuantos ?? 50)))) })
  if (o.estado) q.set('status', o.estado)
  const j = await pedir<{ results: string[]; paging: { total: number } }>('GET', `/users/${usuarioValido(usuario)}/items/search?${q}`, { token }, env)
  return { ids: j.results, total: j.paging.total }
}

export interface NuevoArticulo {
  titulo: string
  categoria: string
  precio: number
  moneda: string
  cantidad: number
  /** gold_special, gold_pro, free… (los tipos que tenga tu país). Nunca «gold» ni «gold_premium» para pruebas. */
  tipoPublicacion: string
  condicion?: 'new' | 'used'
  fotos?: string[]
  /** Atributos que pide la categoría, p. ej. [{ id: 'BRAND', value_name: 'Mi marca' }] */
  atributos?: { id: string; value_name: string }[]
}
/**
 * Publica un artículo. Mientras ML_AMBIENTE no diga «produccion», solo publica artículos de prueba (con el título que
 * pide Mercado Libre para pruebas). Ojo: la nueva forma de publicar («User Products») cambia el uso del título; revisa
 * https://developers.mercadolibre.com.ar/es_ar/publica-productos antes de publicar de verdad.
 */
export async function publicarArticulo(token: string, a: NuevoArticulo, env: Env = process.env): Promise<{ id: string; enlace: string; estado: string }> {
  const c = configMl(env)
  if (!c.produccion && a.titulo !== TITULO_PRUEBA) throw new Error(`Mercado Libre no tiene ambiente de pruebas: mientras pruebas, el título va exactamente «${TITULO_PRUEBA}». Para publicar de verdad pon ML_AMBIENTE=produccion.`)
  if (!c.produccion && /^gold(_premium)?$/.test(a.tipoPublicacion)) throw new Error('Mercado Libre: los artículos de prueba nunca van en «gold» ni «gold_premium».')
  if (!a.titulo?.trim() || a.titulo.length > 255) throw new Error('Mercado Libre: el título es obligatorio (el largo máximo lo pone cada categoría, max_title_length).')
  if (!/^[A-Z]{3}\d{1,12}$/.test(a.categoria ?? '')) throw new Error('Mercado Libre: la categoría va como MLC1234 (usa el predictor de categorías).')
  if (!Number.isFinite(a.precio) || a.precio <= 0) throw new Error('Mercado Libre: el precio va mayor que cero.')
  if (!/^[A-Z]{3}$/.test(a.moneda ?? '')) throw new Error('Mercado Libre: la moneda va en 3 letras (CLP, ARS, MXN…).')
  if (!Number.isInteger(a.cantidad) || a.cantidad < 1) throw new Error('Mercado Libre: la cantidad disponible va entera y mayor que cero.')
  if (!/^[a-z_]{1,30}$/.test(a.tipoPublicacion ?? '')) throw new Error('Mercado Libre: falta el tipo de publicación (como gold_special).')
  const fotos = a.fotos ?? []
  if (fotos.length > 6 || fotos.some((f) => !/^https?:\/\/\S+$/.test(f))) throw new Error('Mercado Libre: hasta 6 fotos, cada una con su dirección http(s).')
  const j = await pedir<{ id: string; permalink: string; status: string }>(
    'POST',
    '/items',
    {
      token,
      json: {
        title: a.titulo,
        category_id: a.categoria,
        price: a.precio,
        currency_id: a.moneda,
        available_quantity: a.cantidad,
        buying_mode: 'buy_it_now',
        listing_type_id: a.tipoPublicacion,
        ...(a.condicion ? { condition: a.condicion } : {}),
        ...(fotos.length ? { pictures: fotos.map((source) => ({ source })) } : {}),
        ...(a.atributos?.length ? { attributes: a.atributos } : {}),
      },
    },
    env,
  )
  return { id: j.id, enlace: j.permalink, estado: j.status }
}

export interface Pedido { id: number; estado: string; total: number; moneda: string; fecha: string; comprador: number; productos: { id: string; titulo: string; cantidad: number; precio: number }[]; pagos: { id: string; estado: string; monto: number }[] }
interface PedidoMl { id: number; status: string; total_amount: number; currency_id: string; date_created: string; buyer: { id: number | string }; order_items: { item: { id: string; title: string }; quantity: number; unit_price: number }[]; payments?: { id: number | string; status: string; transaction_amount: number }[] }
const pedido = (o: PedidoMl): Pedido => ({
  id: o.id,
  estado: o.status,
  total: o.total_amount,
  moneda: o.currency_id,
  fecha: o.date_created,
  comprador: Number(o.buyer.id),
  productos: o.order_items.map((i) => ({ id: i.item.id, titulo: i.item.title, cantidad: i.quantity, precio: i.unit_price })),
  pagos: (o.payments ?? []).map((p) => ({ id: String(p.id), estado: p.status, monto: p.transaction_amount })),
})
/** Los pedidos del vendedor, los más nuevos primero. `estado: 'paid'` = solo los pagados. */
export async function leerPedidos(token: string, vendedor: number | string, o: { estado?: string; desde?: number; cuantos?: number } = {}, env: Env = process.env): Promise<{ pedidos: Pedido[]; total: number }> {
  const q = new URLSearchParams({ seller: usuarioValido(vendedor), sort: 'date_desc', offset: String(Math.max(0, Math.floor(o.desde ?? 0))), limit: String(Math.min(50, Math.max(1, Math.floor(o.cuantos ?? 50)))) })
  if (o.estado) {
    if (!/^[a-z_]{1,30}(,[a-z_]{1,30})*$/.test(o.estado)) throw new Error('Mercado Libre: el estado del pedido va como paid o paid,cancelled.')
    q.set('order.status', o.estado)
  }
  const j = await pedir<{ results: PedidoMl[]; paging: { total: number } }>('GET', `/orders/search?${q}`, { token }, env)
  return { pedidos: j.results.map(pedido), total: j.paging.total }
}
/** Un pedido por su número. */
export async function leerPedido(token: string, id: number | string, env: Env = process.env): Promise<Pedido> {
  if (!/^\d{1,20}$/.test(String(id))) throw new Error('Mercado Libre: el número de pedido va solo con dígitos.')
  return pedido(await pedir<PedidoMl>('GET', `/orders/${id}`, { token }, env))
}
