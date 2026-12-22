/**
 * Avisos en Discord (https://docs.discord.com/developers/resources/webhook). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: la dirección del webhook es secreta (quien la tenga puede escribir en tu canal).
 *
 *   import { enviarAviso } from './conexiones/discord.ts'
 *   await enviarAviso({ texto: 'Nueva venta: pedido #12 por $15.990' })
 *
 * Si además tienes un bot con comandos (interacciones por HTTP), en la ruta que pusiste como «Interactions Endpoint URL»:
 *   const r = await atenderInteraccion(req.headers, cuerpoCrudo, (i) => ({ type: 4, data: { content: '¡Hola!' } }))
 *   res.status(r.estado).json(r.cuerpo)
 *
 * Claves en .env: DISCORD_WEBHOOK_URL (obligatoria: en tu servidor, Ajustes del canal → Integraciones → Webhooks) y
 * DISCORD_PUBLIC_KEY (opcional, solo para bots: «Public Key» de tu app en el portal de desarrolladores).
 * Costo (revisado 2026-12-21): la API no cobra. Límites: Discord los dice en cada respuesta y responde 429 si te pasas;
 * los números fijos para webhooks no están publicados. No uses «Discord» en el nombre de tu producto ni de tu bot.
 */
import { createPublicKey, verify } from 'node:crypto'

type Env = Record<string, string | undefined>
type Cabeceras = Headers | Record<string, string | string[] | undefined>

const WEBHOOK = /^https:\/\/discord\.com\/api(\/v\d{1,2})?\/webhooks\/\d{5,25}\/[A-Za-z0-9_-]{20,200}$/
/** Para probar con un servidor de mentira, solo en este computador. */
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/api\/webhooks\/\d{5,25}\/[A-Za-z0-9_-]{20,200}$/

function webhook(env: Env) {
  const u = env.DISCORD_WEBHOOK_URL?.trim()
  if (!u) throw new Error('Discord: falta DISCORD_WEBHOOK_URL en .env (en tu servidor de Discord: Ajustes del canal → Integraciones → Webhooks → Copiar URL).')
  if (!WEBHOOK.test(u) && !LOCAL.test(u)) throw new Error('Discord: DISCORD_WEBHOOK_URL no parece la dirección de un webhook (empieza con https://discord.com/api/webhooks/). Cópiala de nuevo.')
  return u
}

export interface Aviso {
  /** El texto, hasta 2000 caracteres. */
  texto?: string
  /** Tarjetas («embeds»), hasta 10, con el formato de Discord: { title, description, color, url, fields… }. */
  tarjetas?: Record<string, unknown>[]
  /** Otro nombre para quien escribe (en vez del nombre del webhook). */
  nombre?: string
  /** Otra imagen para quien escribe (dirección https). */
  avatar?: string
  /** Id de un hilo del canal, para escribir dentro de él. */
  hilo?: string
  /** Deja que @everyone, @here, roles y personas avisen de verdad. Por defecto no (se ven como texto). */
  permitirMenciones?: boolean
}

/** Escribe en el canal del webhook. Devuelve el id del mensaje. */
export async function enviarAviso(a: Aviso, env: Env = process.env): Promise<{ id: string }> {
  const url = webhook(env)
  const texto = a.texto?.trim() ? a.texto : undefined
  if (!texto && !a.tarjetas?.length) throw new Error('Discord: el aviso necesita texto o tarjetas.')
  if (texto && texto.length > 2000) throw new Error('Discord: el texto tiene más de 2000 caracteres. Divídelo o usa tarjetas.')
  if (a.tarjetas && a.tarjetas.length > 10) throw new Error('Discord: van 10 tarjetas como máximo por aviso.')
  if (a.avatar && !/^https:\/\/\S+$/.test(a.avatar)) throw new Error('Discord: el avatar tiene que ser una dirección https.')
  if (a.nombre !== undefined && !a.nombre.trim()) throw new Error('Discord: el nombre no puede ir vacío.')
  if (a.hilo && !/^\d{5,25}$/.test(a.hilo)) throw new Error('Discord: el id del hilo son solo números.')
  const q = new URLSearchParams({ wait: 'true', ...(a.hilo ? { thread_id: a.hilo } : {}) })
  let r: Response
  try {
    r = await fetch(`${url}?${q}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ...(texto ? { content: texto } : {}),
        ...(a.tarjetas?.length ? { embeds: a.tarjetas } : {}),
        ...(a.nombre ? { username: a.nombre.trim().slice(0, 80) } : {}),
        ...(a.avatar ? { avatar_url: a.avatar } : {}),
        allowed_mentions: { parse: a.permitirMenciones ? ['users', 'roles', 'everyone'] : [] },
      }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (e) {
    // sin la dirección: lleva el token del webhook
    throw new Error(`Discord: no se pudo conectar (${(e as Error).name === 'TimeoutError' ? 'tardó más de 15 segundos' : 'revisa tu internet'}).`)
  }
  const j = (await r.json().catch(() => null)) as { id?: string; code?: number; message?: string; retry_after?: number } | null
  if (r.status === 429 || typeof j?.retry_after === 'number') throw new Error(`Discord: mandaste demasiados avisos seguidos; espera ${Math.ceil((j?.retry_after ?? Number(r.headers.get('retry-after'))) || 1)} segundos.`)
  if (r.status === 404 || j?.code === 10015) throw new Error('Discord: ese webhook ya no existe (lo borraron). Crea otro y cambia DISCORD_WEBHOOK_URL; no sigas intentando con el viejo.')
  if (!r.ok || !j?.id) throw new Error(`Discord no publicó el aviso (${j?.code ?? r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return { id: j.id }
}

function cabecera(h: Cabeceras, nombre: string): string | undefined {
  const v = h instanceof Headers ? h.get(nombre) : h[nombre]
  return Array.isArray(v) ? v[0] : (v ?? undefined)
}

/**
 * ¿La interacción viene de Discord? Revisa la firma Ed25519 (cabeceras X-Signature-Ed25519 y X-Signature-Timestamp)
 * sobre `marca de tiempo + cuerpo crudo` con DISCORD_PUBLIC_KEY. Usa el cuerpo TAL CUAL llegó (texto, sin parsear).
 */
export function verificarInteraccion(cabeceras: Cabeceras, cuerpoCrudo: string, env: Env = process.env): boolean {
  const clave = env.DISCORD_PUBLIC_KEY?.trim()
  if (!clave) throw new Error('Discord: falta DISCORD_PUBLIC_KEY en .env (portal de desarrolladores de Discord → tu app → General Information → Public Key).')
  if (!/^[0-9a-fA-F]{64}$/.test(clave)) throw new Error('Discord: DISCORD_PUBLIC_KEY tiene que ser de 64 letras y números (hexadecimal). Cópiala de nuevo.')
  const firma = cabecera(cabeceras, 'x-signature-ed25519')
  const tiempo = cabecera(cabeceras, 'x-signature-timestamp')
  if (!firma || !tiempo || !/^[0-9a-fA-F]{128}$/.test(firma)) return false
  try {
    const publica = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(clave, 'hex').toString('base64url') }, format: 'jwk' })
    return verify(null, Buffer.from(tiempo + cuerpoCrudo, 'utf8'), publica, Buffer.from(firma, 'hex'))
  } catch {
    return false
  }
}

export interface Interaccion { type: number; id?: string; token?: string; data?: Record<string, unknown>; [k: string]: unknown }
/**
 * Atiende una interacción completa: si la firma no calza responde 401; al PING (type 1) responde PONG (type 1); al resto,
 * lo que devuelva `responder`, por ejemplo { type: 4, data: { content: 'Listo' } } (type 5 = «pensando…», para
 * contestar después). Discord espera la primera respuesta antes de 3 segundos.
 */
export async function atenderInteraccion(cabeceras: Cabeceras, cuerpoCrudo: string, responder: (i: Interaccion) => unknown, env: Env = process.env): Promise<{ estado: number; cuerpo: unknown }> {
  if (!verificarInteraccion(cabeceras, cuerpoCrudo, env)) return { estado: 401, cuerpo: { error: 'firma inválida' } }
  let i: Interaccion
  try {
    i = JSON.parse(cuerpoCrudo) as Interaccion
  } catch {
    return { estado: 400, cuerpo: { error: 'cuerpo inválido' } }
  }
  if (i.type === 1) return { estado: 200, cuerpo: { type: 1 } }
  return { estado: 200, cuerpo: await responder(i) }
}
