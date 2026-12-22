/**
 * Instagram (API de Instagram con «Instagram Login», de Meta): publicar fotos y carruseles en una cuenta profesional,
 * contestar mensajes directos y recibir avisos (mensajes y comentarios). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: el token nunca debe llegar al navegador.
 * Documentación: https://developers.facebook.com/docs/instagram-platform/
 *
 *   import { publicarImagen, publicarCarrusel, enviarMensaje, leerAviso } from './conexiones/instagram.ts'
 *   await publicarImagen('https://mitienda.cl/fotos/torta.jpg', 'Torta de mil hojas, pídela hoy')
 *   await enviarMensaje(idDeQuienTeEscribio, 'Hola, sí tenemos despacho')   // solo dentro de las 24 horas
 *
 * Recibir avisos (webhook): en tu servidor, una ruta como /api/instagram.
 *   GET  → const r = responderVerificacion(parametrosDeLaUrl); responde r.estado con el texto r.cuerpo.
 *   POST → lee el cuerpo SIN convertirlo (texto o bytes crudos) y llama leerAviso(crudo, cabecera X-Hub-Signature-256).
 *          Si la firma no calza, lanza un error: responde 401. Si calza, responde 200 rápido. Meta reintenta durante 36
 *          horas lo que no recibe con 200, así que puede llegar el mismo aviso dos veces: guarda los `id` ya vistos.
 *
 * Claves en .env: INSTAGRAM_TOKEN (token de usuario de Instagram de larga duración: dura 60 días y se renueva con
 * renovarToken) e INSTAGRAM_CUENTA_ID (el id de tu cuenta profesional). Para recibir avisos: INSTAGRAM_SECRETO_APP
 * («Instagram app secret») e INSTAGRAM_TOKEN_VERIFICACION (lo inventas tú). INSTAGRAM_VERSION (opcional) cambia la
 * versión de la API.
 *
 * Qué pide Meta (revisado 2026-12-21, developers.facebook.com/docs/instagram-platform/overview):
 * - Una cuenta profesional de Instagram (empresa o creador). Con Instagram Login no hace falta página de Facebook.
 * - Permisos: instagram_business_basic siempre; instagram_business_content_publish para publicar;
 *   instagram_business_manage_messages para mensajes; instagram_business_manage_comments para comentarios.
 * - «Acceso estándar» (el que viene) alcanza para cuentas tuyas que agregaste a la app en el panel de Meta. Para cuentas
 *   de otras personas hace falta «acceso avanzado», que pide la revisión de la app de Meta (App Review) y verificar el
 *   negocio.
 * Límites (revisado 2026-12-21): la API no cobra. 100 publicaciones por API cada 24 horas por cuenta (un carrusel cuenta
 * como una; otra parte de la documentación dice 50: pendiente de confirmar cuál vale). Solo fotos JPEG de hasta 8 MB,
 * proporción entre 4:5 y 1,91:1, y la foto tiene que estar en una dirección pública (https) cuando se publica. Texto de
 * hasta 2.200 caracteres, 30 hashtags y 20 menciones. Carrusel de hasta 20 fotos. Mensajes de hasta 1.000 bytes.
 */
import { Buffer } from 'node:buffer'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>

/** Versión de la API que usan los ejemplos oficiales al revisar (2026-12-21). */
const VERSION = 'v27.0'
/** Para probar con un servidor de mentira se acepta INSTAGRAM_URL, pero solo en este computador. */
export function direccion(env: Env = process.env) {
  const u = env.INSTAGRAM_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://graph.instagram.com'
}
function version(env: Env) {
  const v = env.INSTAGRAM_VERSION?.trim()
  if (!v) return VERSION
  if (!/^v\d{1,3}\.\d$/.test(v)) throw new Error('Instagram: INSTAGRAM_VERSION va así: v27.0.')
  return v
}
function token(env: Env) {
  const t = env.INSTAGRAM_TOKEN?.trim()
  if (!t) throw new Error('Instagram: falta INSTAGRAM_TOKEN en .env (se saca en Meta for Developers > tu app > Instagram > API setup with Instagram login > Generate access tokens).')
  return t
}
function cuenta(env: Env) {
  const id = env.INSTAGRAM_CUENTA_ID?.trim()
  if (!id || !/^\d{5,30}$/.test(id)) throw new Error('Instagram: falta INSTAGRAM_CUENTA_ID en .env (el id de tu cuenta profesional, solo números; sale junto al token en Meta for Developers).')
  return id
}

interface ErrorMeta { message?: string; code?: number; error_subcode?: number; error_user_msg?: string }
function explicar(estado: number, e: ErrorMeta | undefined): string {
  const c = e?.code
  if (c === 190 || estado === 401) return 'Instagram no aceptó el token: revisa INSTAGRAM_TOKEN en .env. Dura 60 días; renuévalo con renovarToken antes de que venza (si ya venció, genera otro en Meta for Developers).'
  if (c === 10 || c === 200 || estado === 403) return 'Instagram: a tu app le falta un permiso para esto (instagram_business_content_publish para publicar, instagram_business_manage_messages para mensajes). Si la cuenta no es tuya, la app necesita acceso avanzado (revisión de Meta).'
  if (c === 4 || c === 17 || c === 32 || c === 613 || estado === 429) return 'Instagram: llegaste a un límite de Meta (publicaciones por día o llamadas por hora). Espera un rato y vuelve a intentar.'
  if (c === 551) return 'Instagram: esa persona no está disponible para recibir mensajes.'
  return `Instagram respondió con un problema (${c ?? estado}): ${e?.error_user_msg ?? e?.message ?? 'respuesta inesperada'}`
}

async function pedir<T>(env: Env, metodo: 'GET' | 'POST', ruta: string, cuerpo?: Record<string, unknown>): Promise<T> {
  const t = token(env)
  const r = await fetch(`${direccion(env)}/${version(env)}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${t}`, ...(cuerpo ? { 'content-type': 'application/json' } : {}) },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: ErrorMeta }) | null
  if (!r.ok || !j || j.error) throw new Error(explicar(r.status, j?.error))
  return j
}

function revisarFoto(url: string) {
  let u: URL
  try {
    u = new URL(String(url ?? ''))
  } catch {
    throw new Error('Instagram: la foto tiene que ser una dirección completa, por ejemplo https://mitienda.cl/fotos/torta.jpg.')
  }
  if (u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.)/.test(u.hostname) || url.length > 2000) throw new Error('Instagram: la foto tiene que estar en una dirección pública con https (Instagram la baja desde ahí; no sirve una de tu computador).')
  return u.toString()
}
function revisarTexto(texto: string | undefined) {
  if (texto === undefined) return undefined
  if (typeof texto !== 'string') throw new Error('Instagram: el texto de la publicación tiene que ser texto.')
  if ([...texto].length > 2200) throw new Error('Instagram: el texto tiene más de 2.200 caracteres.')
  if ((texto.match(/#[\p{L}\p{N}_]+/gu) ?? []).length > 30) throw new Error('Instagram: el texto tiene más de 30 hashtags.')
  if ((texto.match(/@[\w.]+/g) ?? []).length > 20) throw new Error('Instagram: el texto menciona a más de 20 cuentas.')
  return texto
}

export interface OpcionesPublicar {
  /** Cada cuánto revisar si Instagram terminó de preparar la foto (ms) y cuántas veces. */
  esperaMs?: number
  intentos?: number
}
const dormir = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** Espera a que el «contenedor» quede listo (FINISHED) antes de publicarlo. */
async function esperarListo(env: Env, contenedor: string, o: OpcionesPublicar) {
  const intentos = Math.min(Math.max(o.intentos ?? 10, 1), 30)
  for (let i = 0; i < intentos; i++) {
    const j = await pedir<{ status_code?: string }>(env, 'GET', `/${contenedor}?fields=status_code`)
    if (j.status_code === 'FINISHED') return
    if (j.status_code === 'ERROR') throw new Error('Instagram no pudo preparar la foto. Revisa que sea JPEG, de hasta 8 MB, con proporción entre 4:5 y 1,91:1, y que la dirección se abra sin clave.')
    if (j.status_code === 'EXPIRED') throw new Error('Instagram: la publicación preparada venció (hay 24 horas para publicarla). Vuelve a intentar.')
    if (j.status_code === 'PUBLISHED') return
    await dormir(o.esperaMs ?? 3000)
  }
  throw new Error('Instagram: la foto sigue preparándose. Vuelve a intentar en un minuto.')
}

async function publicarContenedor(env: Env, contenedor: string, o: OpcionesPublicar) {
  await esperarListo(env, contenedor, o)
  const j = await pedir<{ id?: string }>(env, 'POST', `/${cuenta(env)}/media_publish`, { creation_id: contenedor })
  if (!j.id) throw new Error('Instagram: la respuesta vino sin id de publicación.')
  return { id: j.id }
}

/** Publica una foto (JPEG en una dirección https pública) con su texto. Devuelve el id de la publicación. */
export async function publicarImagen(urlFoto: string, texto?: string, o: OpcionesPublicar = {}, env: Env = process.env): Promise<{ id: string }> {
  const image_url = revisarFoto(urlFoto)
  const caption = revisarTexto(texto)
  const c = await pedir<{ id?: string }>(env, 'POST', `/${cuenta(env)}/media`, { image_url, ...(caption !== undefined ? { caption } : {}) })
  if (!c.id) throw new Error('Instagram: la respuesta vino sin id de contenedor.')
  return publicarContenedor(env, c.id, o)
}

/** Publica un carrusel de 2 a 20 fotos (se recortan según la primera; por defecto cuadradas). */
export async function publicarCarrusel(urlsFotos: string[], texto?: string, o: OpcionesPublicar = {}, env: Env = process.env): Promise<{ id: string }> {
  if (!Array.isArray(urlsFotos) || urlsFotos.length < 2 || urlsFotos.length > 20) throw new Error('Instagram: un carrusel lleva entre 2 y 20 fotos.')
  const fotos = urlsFotos.map(revisarFoto)
  const caption = revisarTexto(texto)
  const id = cuenta(env)
  const hijos: string[] = []
  for (const image_url of fotos) {
    const c = await pedir<{ id?: string }>(env, 'POST', `/${id}/media`, { image_url, is_carousel_item: true })
    if (!c.id) throw new Error('Instagram: la respuesta vino sin id de contenedor.')
    hijos.push(c.id)
  }
  for (const h of hijos) await esperarListo(env, h, o)
  const c = await pedir<{ id?: string }>(env, 'POST', `/${id}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), ...(caption !== undefined ? { caption } : {}) })
  if (!c.id) throw new Error('Instagram: la respuesta vino sin id de contenedor.')
  return publicarContenedor(env, c.id, o)
}

/**
 * Contesta un mensaje directo. `para` es el id de Instagram de la persona (IGSID), el que llega en leerAviso. Solo
 * funciona dentro de las 24 horas desde que esa persona te escribió (máx. 1.000 bytes de texto).
 */
export async function enviarMensaje(para: string, texto: string, env: Env = process.env): Promise<{ id: string; para: string }> {
  if (!/^\d{5,30}$/.test(String(para ?? ''))) throw new Error('Instagram: el destinatario es el id que llega en el aviso del mensaje (solo números), no el nombre de usuario.')
  if (!texto?.trim()) throw new Error('Instagram: el mensaje está vacío.')
  if (Buffer.byteLength(texto, 'utf8') > 1000) throw new Error('Instagram: el mensaje pasa de 1.000 bytes (unas 1.000 letras sin tildes ni emojis). Divídelo en dos.')
  const j = await pedir<{ recipient_id?: string; message_id?: string }>(env, 'POST', `/${cuenta(env)}/messages`, { recipient: { id: para }, message: { text: texto } })
  if (!j.message_id) throw new Error('Instagram: la respuesta vino sin id de mensaje.')
  return { id: j.message_id, para: j.recipient_id ?? para }
}

/**
 * Renueva el token de larga duración por otros 60 días (tiene que tener al menos 24 horas y no estar vencido).
 * Devuelve el token nuevo: guárdalo tú en .env (Puzel nunca escribe .env).
 */
export async function renovarToken(env: Env = process.env): Promise<{ token: string; venceEnSegundos: number }> {
  const t = token(env)
  const q = new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: t })
  const r = await fetch(`${direccion(env)}/refresh_access_token?${q}`, { signal: AbortSignal.timeout(15_000) })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: ErrorMeta } | null
  if (!r.ok || !j?.access_token) throw new Error(j?.error?.code === 190 ? 'Instagram: el token ya venció o tiene menos de 24 horas; no se puede renovar. Genera otro en Meta for Developers.' : explicar(r.status, j?.error))
  return { token: j.access_token, venceEnSegundos: j.expires_in ?? 0 }
}

/** Compara dos secretos sin delatar por el tiempo cuántas letras calzan (ni el largo). */
function iguales(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

/**
 * Cuando configuras el webhook, Meta llama con GET ?hub.mode=subscribe&hub.verify_token=…&hub.challenge=….
 * Si el token es el tuyo, hay que responder 200 con el challenge tal cual; si no, 403.
 */
export function responderVerificacion(p: URLSearchParams | Record<string, string | undefined>, env: Env = process.env): { estado: 200 | 403; cuerpo: string } {
  const v = (k: string) => (p instanceof URLSearchParams ? p.get(k) ?? undefined : p[k]) ?? ''
  const mio = env.INSTAGRAM_TOKEN_VERIFICACION?.trim()
  const challenge = v('hub.challenge')
  if (!mio || v('hub.mode') !== 'subscribe' || !iguales(v('hub.verify_token'), mio) || !challenge || !/^\d{1,200}$/.test(challenge)) return { estado: 403, cuerpo: '' }
  return { estado: 200, cuerpo: challenge }
}

/**
 * Revisa la cabecera X-Hub-Signature-256 («sha256=<hex>»): HMAC-SHA256 del cuerpo tal como llegó, con el secreto de tu
 * app. Usa el cuerpo crudo: si lo conviertes a objeto y de vuelta a texto, la firma ya no calza.
 */
export function verificarFirma(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): boolean {
  const secreto = env.INSTAGRAM_SECRETO_APP?.trim()
  if (!secreto) throw new Error('Instagram: falta INSTAGRAM_SECRETO_APP en .env para revisar los avisos (Meta for Developers > tu app > Instagram > API setup with Instagram login > Instagram app secret).')
  const h = Array.isArray(cabecera) ? cabecera[0] : cabecera
  const m = /^sha256=([a-f0-9]{64})$/i.exec(String(h ?? '').trim())
  if (!m) return false
  const esperada = createHmac('sha256', secreto).update(crudo).digest()
  return timingSafeEqual(esperada, Buffer.from(m[1]!.toLowerCase(), 'hex'))
}

export interface MensajeRecibido {
  /** id del mensaje: guárdalo para no procesar dos veces el mismo. */
  id: string
  /** id de Instagram de quien escribe (IGSID): úsalo en enviarMensaje. */
  de: string
  fecha: Date
  texto?: string
}
export interface ComentarioRecibido { id: string; deId?: string; usuario?: string; texto?: string; publicacionId?: string }

interface Valor { id?: string; text?: string; from?: { id?: string; username?: string }; media?: { id?: string } }
interface Cuerpo {
  object?: string
  entry?: {
    id?: string
    messaging?: { sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number; message?: { mid?: string; text?: string; is_echo?: boolean } }[]
    field?: string
    value?: Valor
    changes?: { field?: string; value?: Valor }[]
  }[]
}

/**
 * Lee un aviso del webhook (POST): primero revisa la firma y, si no calza, lanza un error (responde 401 y no lo uses).
 * Devuelve los mensajes directos nuevos (sin los que mandaste tú) y los comentarios nuevos en tus publicaciones.
 */
export function leerAviso(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): { mensajes: MensajeRecibido[]; comentarios: ComentarioRecibido[] } {
  if (!verificarFirma(crudo, cabecera, env)) throw new Error('Instagram: la firma del aviso no calza. No lo uses: puede ser falso.')
  let j: Cuerpo
  try {
    j = JSON.parse(typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')) as Cuerpo
  } catch {
    throw new Error('Instagram: el aviso no es JSON.')
  }
  const mensajes: MensajeRecibido[] = []
  const comentarios: ComentarioRecibido[] = []
  if (j.object !== 'instagram') return { mensajes, comentarios }
  const comentario = (v: Valor | undefined) => {
    if (v?.id) comentarios.push({ id: v.id, deId: v.from?.id, usuario: v.from?.username, texto: v.text, publicacionId: v.media?.id })
  }
  for (const e of j.entry ?? []) {
    for (const m of e.messaging ?? []) {
      const de = m.sender?.id
      // los mensajes que manda tu propia cuenta también llegan («eco»): no son de un cliente
      if (!m.message?.mid || !de || m.message.is_echo || de === e.id) continue
      mensajes.push({ id: m.message.mid, de, fecha: new Date(Number(m.timestamp ?? 0)), ...(m.message.text !== undefined ? { texto: m.message.text } : {}) })
    }
    if (e.field === 'comments') comentario(e.value)
    for (const c of e.changes ?? []) if (c.field === 'comments') comentario(c.value)
  }
  return { mensajes, comentarios }
}
