/**
 * Avisos en Slack con un Incoming Webhook (https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks) y
 * revisión de la firma de lo que Slack le manda a tu app (https://docs.slack.dev/authentication/verifying-requests-from-slack).
 * Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la dirección del webhook es secreta.
 *
 *   import { enviarAviso, verificarPeticion } from './conexiones/slack.ts'
 *   await enviarAviso({ texto: 'Nuevo pedido #12 por $15.990' })
 *   if (!verificarPeticion(req.headers, cuerpoCrudo)) return res.status(401).end()   // comandos, botones, eventos
 *
 * Claves en .env: SLACK_WEBHOOK_URL (obligatoria: api.slack.com/apps → tu app → Incoming Webhooks → Add New Webhook) y
 * SLACK_SIGNING_SECRET (opcional, para recibir comandos o botones: Basic Information → App Credentials → Signing Secret).
 * El webhook escribe siempre en el canal que elegiste al crearlo, con el nombre e ícono de tu app (no se cambian).
 * Límite (revisado 2026-12-21): 1 mensaje por segundo por webhook, con ráfagas cortas permitidas; si te pasas, 429.
 * Costo: se prueba en un espacio de trabajo gratis propio (el precio de la API no está confirmado en esta revisión).
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
type Cabeceras = Headers | Record<string, string | string[] | undefined>

const WEBHOOK = /^https:\/\/hooks\.(slack|slack-gov)\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+$/
/** Para probar con un servidor de mentira, solo en este computador. */
const LOCAL = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+$/
/** Margen de la marca de tiempo: el ejemplo oficial rechaza las de más de 5 minutos (evita que repitan una petición vieja). */
export const TOLERANCIA_SEGUNDOS = 60 * 5

const ERRORES: Record<string, string> = {
  invalid_payload: 'el mensaje está mal armado',
  no_text: 'falta el texto',
  invalid_token: 'la dirección del webhook ya no sirve; crea otra',
  no_active_hooks: 'el webhook está desactivado o lo borraron',
  no_service: 'el webhook está desactivado o lo borraron',
  no_service_id: 'el webhook está desactivado o lo borraron',
  channel_is_archived: 'el canal está archivado',
  channel_not_found: 'el canal ya no existe',
  action_prohibited: 'un administrador no deja publicar ahí',
  posting_to_general_channel_denied: 'no te dejan publicar en #general',
  team_disabled: 'el espacio de trabajo está desactivado',
  too_many_attachments: 'van más de 100 adjuntos',
}

function webhook(env: Env) {
  const u = env.SLACK_WEBHOOK_URL?.trim()
  if (!u) throw new Error('Slack: falta SLACK_WEBHOOK_URL en .env (api.slack.com/apps → tu app → Incoming Webhooks → Add New Webhook).')
  if (!WEBHOOK.test(u) && !LOCAL.test(u)) throw new Error('Slack: SLACK_WEBHOOK_URL no parece un webhook de Slack (empieza con https://hooks.slack.com/services/). Cópiala de nuevo.')
  return u
}

export interface Aviso {
  /** El texto (con el formato mrkdwn de Slack). Si mandas bloques, es lo que se ve en la notificación. */
  texto: string
  /** Bloques de Block Kit, con el formato de Slack: [{ type: 'section', text: { type: 'mrkdwn', text: '*Hola*' } }]. */
  bloques?: Record<string, unknown>[]
}

/** Publica en el canal del webhook. */
export async function enviarAviso(a: Aviso, env: Env = process.env): Promise<{ ok: true }> {
  const url = webhook(env)
  if (!a.texto?.trim()) throw new Error('Slack: el aviso necesita texto (aunque mandes bloques, se usa en la notificación).')
  if (a.bloques && !Array.isArray(a.bloques)) throw new Error('Slack: los bloques van en una lista.')
  let r: Response
  try {
    r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: a.texto, ...(a.bloques?.length ? { blocks: a.bloques } : {}) }),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (e) {
    // sin la dirección: es secreta
    throw new Error(`Slack: no se pudo conectar (${(e as Error).name === 'TimeoutError' ? 'tardó más de 15 segundos' : 'revisa tu internet'}).`)
  }
  let codigo = (await r.text().catch(() => '')).trim()
  // Slack responde texto plano («ok» o el código del error); se acepta también entre comillas, como JSON
  if (codigo.startsWith('"')) codigo = String((() => { try { return JSON.parse(codigo) } catch { return codigo } })())
  if (r.status === 429) throw new Error(`Slack: mandaste demasiados avisos seguidos; espera ${Number(r.headers.get('retry-after')) || 1} segundos (1 por segundo como máximo).`)
  if (r.ok && codigo === 'ok') return { ok: true }
  const motivo = /^[a-z_]{2,60}$/.test(codigo) ? `${codigo}${ERRORES[codigo] ? `: ${ERRORES[codigo]}` : ''}` : 'respuesta inesperada'
  throw new Error(`Slack no publicó el aviso (${r.status}): ${motivo}.`)
}

function cabecera(h: Cabeceras, nombre: string): string | undefined {
  const v = h instanceof Headers ? h.get(nombre) : h[nombre]
  return Array.isArray(v) ? v[0] : (v ?? undefined)
}
/** Compara sin dar pistas por el tiempo que tarda (ni por el largo). */
function iguales(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

/**
 * ¿La petición viene de Slack? Firma v0: HMAC-SHA256 con SLACK_SIGNING_SECRET sobre `v0:<marca de tiempo>:<cuerpo crudo>`,
 * comparada con X-Slack-Signature; y la marca X-Slack-Request-Timestamp no puede tener más de 5 minutos de diferencia.
 * Usa el cuerpo TAL CUAL llegó (texto, sin parsear). Si es false, responde 401.
 */
export function verificarPeticion(cabeceras: Cabeceras, cuerpoCrudo: string, env: Env = process.env, ahora = Date.now()): boolean {
  const secreto = env.SLACK_SIGNING_SECRET?.trim()
  if (!secreto) throw new Error('Slack: falta SLACK_SIGNING_SECRET en .env (api.slack.com/apps → tu app → Basic Information → Signing Secret).')
  const tiempo = cabecera(cabeceras, 'x-slack-request-timestamp')
  const firma = cabecera(cabeceras, 'x-slack-signature')
  if (!tiempo || !firma || !/^\d{1,12}$/.test(tiempo)) return false
  if (Math.abs(Math.floor(ahora / 1000) - Number(tiempo)) > TOLERANCIA_SEGUNDOS) return false
  const esperada = `v0=${createHmac('sha256', secreto).update(`v0:${tiempo}:${cuerpoCrudo}`).digest('hex')}`
  return iguales(firma, esperada)
}

/** Los comandos (/algo) y botones llegan como formulario: esto lo convierte en objeto (después de verificar la firma). */
export function leerFormulario(cuerpoCrudo: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(cuerpoCrudo))
}
