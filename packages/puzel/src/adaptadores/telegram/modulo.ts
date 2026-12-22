/**
 * Bots de Telegram con la Bot API (https://core.telegram.org/bots/api). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: la clave del bot nunca debe llegar al navegador.
 *
 *   import { enviarMensaje, verificarWebhook } from './conexiones/telegram.ts'
 *   await enviarMensaje({ texto: 'Nuevo pedido: #12 por $15.990' })            // al chat de TELEGRAM_CHAT_ID
 *   if (!verificarWebhook(req.headers)) return res.status(401).end()          // en la ruta que recibe los avisos
 *
 * Claves en .env: TELEGRAM_BOT_TOKEN (obligatoria: la da @BotFather al crear el bot), TELEGRAM_CHAT_ID (opcional: el
 * chat al que se manda por defecto) y TELEGRAM_WEBHOOK_SECRET (opcional: para comprobar que los avisos vienen de
 * Telegram; solo letras, números, _ y -, de 1 a 256).
 * Límites (FAQ de bots, revisado 2026-12-21): mandar a los usuarios no cobra; en un mismo chat no más de 1 mensaje por
 * segundo, en un grupo no más de 20 por minuto y en total unos 30 por segundo. Si te pasas, Telegram responde 429.
 */
import { createHash, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
type Cabeceras = Headers | Record<string, string | string[] | undefined>

/** Para probar con un servidor de mentira se acepta TELEGRAM_URL, pero solo en este computador. */
function base(env: Env) {
  const u = env.TELEGRAM_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return u
  return 'https://api.telegram.org'
}

function token(env: Env) {
  const t = env.TELEGRAM_BOT_TOKEN?.trim()
  if (!t) throw new Error('Telegram: falta TELEGRAM_BOT_TOKEN en .env (te lo da @BotFather en Telegram al crear el bot con /newbot).')
  // forma de la documentación: 123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(t)) throw new Error('Telegram: TELEGRAM_BOT_TOKEN no tiene la forma esperada (números, dos puntos y letras). Cópialo de nuevo desde @BotFather.')
  return t
}

interface RespuestaBot<T> { ok: boolean; result?: T; description?: string; error_code?: number; parameters?: { retry_after?: number } }

async function llamar<T>(metodo: string, cuerpo: unknown, env: Env): Promise<T> {
  const url = `${base(env)}/bot${token(env)}/${metodo}`
  let r: Response
  try {
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(15_000) })
  } catch (e) {
    // sin la dirección: lleva la clave del bot
    throw new Error(`Telegram: no se pudo conectar (${(e as Error).name === 'TimeoutError' ? 'tardó más de 15 segundos' : 'revisa tu internet'}).`)
  }
  const j = (await r.json().catch(() => null)) as RespuestaBot<T> | null
  if (r.status === 429 || j?.error_code === 429) {
    const espera = j?.parameters?.retry_after
    throw new Error(`Telegram: mandaste demasiados mensajes seguidos${espera ? `; espera ${espera} segundos` : ''}. En un mismo chat, no más de 1 por segundo.`)
  }
  if (r.status === 401 || j?.error_code === 401) throw new Error('Telegram: la clave del bot no sirve (401). Revisa TELEGRAM_BOT_TOKEN en .env.')
  if (!r.ok || !j?.ok || j.result === undefined) throw new Error(`Telegram no hizo lo pedido (${j?.error_code ?? r.status}): ${j?.description ?? 'respuesta inesperada'}`)
  return j.result
}

export interface Mensaje {
  texto: string
  /** Id del chat (número, negativo en grupos) o @canal. Vacío = TELEGRAM_CHAT_ID. */
  chat?: string | number
  /** Formato del texto: 'HTML' o 'MarkdownV2'. Vacío = texto tal cual. */
  formato?: 'HTML' | 'MarkdownV2'
  /** Llega sin sonido. */
  silencioso?: boolean
}

const CHAT = /^(-?\d{1,20}|@[A-Za-z0-9_]{1,64})$/

/** Manda un mensaje de texto. Devuelve el id del mensaje y del chat. */
export async function enviarMensaje(m: Mensaje, env: Env = process.env): Promise<{ id: number; chat: number }> {
  token(env)
  const chat = String(m.chat ?? env.TELEGRAM_CHAT_ID ?? '').trim()
  if (!chat) throw new Error('Telegram: falta a qué chat mandar (pon TELEGRAM_CHAT_ID en .env o pasa «chat»). Para saber el id, escríbele al bot y mira getUpdates.')
  if (!CHAT.test(chat)) throw new Error('Telegram: el chat va como número (por ejemplo -1001234567890) o como @nombre_del_canal.')
  if (!m.texto?.trim()) throw new Error('Telegram: el mensaje necesita texto.')
  // la API acepta 1-4096 caracteres (después de leer el formato); sin formato se revisa aquí
  if (!m.formato && m.texto.length > 4096) throw new Error('Telegram: el mensaje tiene más de 4096 caracteres. Divídelo en partes.')
  if (m.formato && m.formato !== 'HTML' && m.formato !== 'MarkdownV2') throw new Error("Telegram: el formato va 'HTML' o 'MarkdownV2'.")
  const r = await llamar<{ message_id: number; chat: { id: number } }>('sendMessage', {
    chat_id: /^-?\d+$/.test(chat) ? Number(chat) : chat,
    text: m.texto,
    ...(m.formato ? { parse_mode: m.formato } : {}),
    ...(m.silencioso ? { disable_notification: true } : {}),
  }, env)
  return { id: r.message_id, chat: r.chat.id }
}

const SECRETO = /^[A-Za-z0-9_-]{1,256}$/
function secreto(env: Env) {
  const s = env.TELEGRAM_WEBHOOK_SECRET?.trim()
  if (!s) throw new Error('Telegram: falta TELEGRAM_WEBHOOK_SECRET en .env (inventa una frase larga con letras, números, _ y -).')
  if (!SECRETO.test(s)) throw new Error('Telegram: TELEGRAM_WEBHOOK_SECRET solo puede tener letras, números, _ y -, de 1 a 256.')
  return s
}

export interface Webhook {
  /** Dirección https de tu servidor que recibe los avisos (por ejemplo https://tu.app/api/telegram). */
  url: string
  /** Qué avisos recibir, por ejemplo ['message', 'callback_query']. Vacío = los de siempre. */
  tipos?: string[]
  /** Borra los avisos que quedaron pendientes. */
  borrarPendientes?: boolean
}

/** Le dice a Telegram a qué dirección mandar los avisos, con TELEGRAM_WEBHOOK_SECRET como contraseña. */
export async function configurarWebhook(w: Webhook, env: Env = process.env): Promise<true> {
  if (!/^https:\/\/\S+$/.test(w.url)) throw new Error('Telegram: la dirección del webhook tiene que empezar con https://.')
  if (w.tipos && !w.tipos.every((x) => /^[a-z_]{1,40}$/.test(x))) throw new Error('Telegram: los tipos de aviso van en minúsculas, como «message».')
  await llamar<true>('setWebhook', { url: w.url, secret_token: secreto(env), ...(w.tipos ? { allowed_updates: w.tipos } : {}), ...(w.borrarPendientes ? { drop_pending_updates: true } : {}) }, env)
  return true
}

/** Deja de recibir avisos en la dirección (por ejemplo, para volver a getUpdates). */
export async function quitarWebhook(env: Env = process.env): Promise<true> {
  await llamar<true>('deleteWebhook', {}, env)
  return true
}

function cabecera(h: Cabeceras, nombre: string): string | undefined {
  const v = h instanceof Headers ? h.get(nombre) : (h[nombre] ?? h[nombre.toLowerCase()])
  return Array.isArray(v) ? v[0] : (v ?? undefined)
}
/** Compara sin dar pistas por el tiempo que tarda (ni por el largo). */
function iguales(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

/**
 * ¿El aviso que llegó viene de Telegram? Revisa la cabecera X-Telegram-Bot-Api-Secret-Token contra
 * TELEGRAM_WEBHOOK_SECRET. Si es false, responde 401 y no hagas nada con el aviso.
 */
export function verificarWebhook(cabeceras: Cabeceras, env: Env = process.env): boolean {
  const esperado = secreto(env)
  const llego = cabecera(cabeceras, 'x-telegram-bot-api-secret-token')
  return typeof llego === 'string' && iguales(llego, esperado)
}

/** Lo más usado de un aviso: quién escribió, en qué chat y qué dijo (o null si no es un mensaje de texto). */
export function leerMensaje(aviso: unknown): { chat: number; de?: string; texto: string } | null {
  const m = (aviso as { message?: { chat?: { id?: number }; from?: { first_name?: string; username?: string }; text?: string } } | null)?.message
  if (!m || typeof m.chat?.id !== 'number' || typeof m.text !== 'string') return null
  return { chat: m.chat.id, de: m.from?.username ?? m.from?.first_name, texto: m.text }
}
