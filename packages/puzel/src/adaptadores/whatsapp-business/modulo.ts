/**
 * WhatsApp Business (Cloud API de Meta): mandar y recibir mensajes de WhatsApp desde tu app. Lo agregó Puzel desde la
 * Tienda de conexiones. Va en el servidor de tu app: el token nunca debe llegar al navegador.
 * Documentación: https://developers.facebook.com/docs/whatsapp/cloud-api/get-started
 *
 *   import { enviarTexto, enviarPlantilla, responderVerificacion, leerAviso } from './conexiones/whatsapp.ts'
 *   await enviarPlantilla('+56912345678', 'pedido_listo', { idioma: 'es', parametros: ['Ana', 'pedido-12'] })
 *   await enviarTexto('+56912345678', 'Tu pedido va en camino')   // solo si te escribió en las últimas 24 horas
 *
 * Recibir mensajes (webhook): en tu servidor, una ruta como /api/whatsapp.
 *   GET  → const r = responderVerificacion(parametrosDeLaUrl); responde r.estado con el texto r.cuerpo.
 *   POST → lee el cuerpo SIN convertirlo (texto o bytes crudos) y llama leerAviso(crudo, cabecera X-Hub-Signature-256).
 *          Si la firma no calza, lanza un error: responde 401. Si calza, responde 200 rápido. Meta reintenta hasta 7 días
 *          lo que no recibe con 200, así que puede llegar el mismo mensaje dos veces: guarda los `id` ya vistos.
 *
 * Claves en .env: WHATSAPP_TOKEN y WHATSAPP_NUMERO_ID (obligatorias, en Meta for Developers > tu app > WhatsApp >
 * API Setup). Para recibir: WHATSAPP_SECRETO_APP (App settings > Basic > App secret) y WHATSAPP_TOKEN_VERIFICACION
 * (lo inventas tú y pones el mismo en la configuración del webhook). WHATSAPP_VERSION (opcional) cambia la versión de
 * la API de Meta.
 *
 * Probar gratis (revisado 2026-12-21): Meta te da un número de prueba en API Setup; los números de prueba tienen
 * límites más suaves y no piden forma de pago para mandar plantillas. Solo pueden escribir a los números que agregues
 * en la lista de destinatarios (si no, error 131030). Cuántos números se pueden agregar: pendiente de confirmar en la
 * documentación nueva. El token temporal de API Setup vence pronto; para algo que dure, crea un token de «usuario del
 * sistema» en tu portafolio de negocio.
 * Reglas y precios reales (revisado 2026-12-21, developers.facebook.com/documentation/business-messaging/whatsapp/):
 * - Ventana de atención: cuando una persona te escribe se abren 24 horas en que puedes mandarle texto libre. Fuera de
 *   esa ventana solo plantillas aprobadas por Meta (si no, error 131047).
 * - Cada número tiene 1.000 mensajes de servicio gratis al mes; desde el 1 de octubre de 2026 se cobra desde el 1.001
 *   (sin forma de pago, Meta solo entrega los gratis). Las plantillas se cobran por mensaje entregado, según su tipo
 *   (marketing, utilidad, autenticación) y el país de quien recibe.
 * - Un portafolio nuevo puede escribir a 250 personas distintas por día fuera de la ventana; sube a 2.000 al verificar
 *   el negocio (o tras 2.000 mensajes entregados en 30 días), y después sola hasta 10.000, 100.000 y sin límite.
 * - Cada número manda hasta 80 mensajes por segundo.
 */
import { Buffer } from 'node:buffer'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>

/** Versión de la API de Meta que usan los ejemplos oficiales al revisar (2026-12-21). */
const VERSION = 'v27.0'
function base(env: Env) {
  const u = env.WHATSAPP_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://graph.facebook.com'
}
function version(env: Env) {
  const v = env.WHATSAPP_VERSION?.trim()
  if (!v) return VERSION
  if (!/^v\d{1,3}\.\d$/.test(v)) throw new Error('WhatsApp: WHATSAPP_VERSION va así: v27.0.')
  return v
}

/** Número en formato internacional: + opcional y de 8 a 15 dígitos (se aceptan espacios y guiones al escribirlo). */
function numero(para: string): string {
  const n = String(para ?? '').replace(/[\s\-()]/g, '')
  if (!/^\+?\d{8,15}$/.test(n)) throw new Error('WhatsApp: el número va con código de país, por ejemplo +56912345678.')
  return n
}

interface ErrorMeta { message?: string; code?: number; error_data?: { details?: string } }
const LIMITE = 'WhatsApp: llegaste a un límite de envíos de Meta. Espera un rato y manda más despacio.'
function explicar(estado: number, e: ErrorMeta | undefined): string {
  const c = e?.code
  if (c === 190 || c === 0 || estado === 401) return 'WhatsApp no aceptó el token: revisa WHATSAPP_TOKEN en .env (el temporal de API Setup vence pronto; usa uno de usuario del sistema).'
  if (c === 131030) return 'WhatsApp: ese número no está en tu lista de destinatarios. Con el número de prueba, agrégalo en Meta for Developers > WhatsApp > API Setup.'
  if (c === 131047) return 'WhatsApp: pasaron más de 24 horas desde que esa persona te escribió. Usa enviarPlantilla con una plantilla aprobada.'
  if (c === 132001) return 'WhatsApp: esa plantilla no existe en ese idioma o Meta aún no la aprueba. Revisa el nombre y el idioma en WhatsApp Manager.'
  if (c === 132000) return 'WhatsApp: la cantidad de datos no calza con los espacios {{ }} de la plantilla.'
  if (c === 131056) return 'WhatsApp: mandaste demasiados mensajes seguidos a esa misma persona. Espera antes de volver a escribirle.'
  if (c === 130429 || c === 80007 || c === 4 || estado === 429) return LIMITE
  return `WhatsApp respondió con un problema (${c ?? estado}): ${e?.message ?? 'respuesta inesperada'}`
}

async function mandar(env: Env, mensaje: Record<string, unknown>): Promise<{ id: string; waId?: string }> {
  const token = env.WHATSAPP_TOKEN?.trim()
  if (!token) throw new Error('WhatsApp: falta WHATSAPP_TOKEN en .env (se saca en Meta for Developers > tu app > WhatsApp > API Setup).')
  const id = env.WHATSAPP_NUMERO_ID?.trim()
  if (!id || !/^\d{5,30}$/.test(id)) throw new Error('WhatsApp: falta WHATSAPP_NUMERO_ID en .env (el «Phone number ID» de API Setup, solo números).')
  const r = await fetch(`${base(env)}/${version(env)}/${id}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', ...mensaje }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { error?: ErrorMeta; messages?: { id?: string }[]; contacts?: { wa_id?: string }[] } | null
  if (!r.ok || !j || j.error) throw new Error(explicar(r.status, j?.error))
  const mid = j.messages?.[0]?.id
  if (!mid) throw new Error('WhatsApp: la respuesta vino sin id de mensaje.')
  return { id: mid, waId: j.contacts?.[0]?.wa_id }
}

/**
 * Manda un texto libre (máx. 4.096 caracteres). Solo funciona dentro de las 24 horas desde que esa persona te escribió.
 * `responderA`: id de un mensaje suyo para que salga como respuesta a ese mensaje.
 */
export async function enviarTexto(para: string, texto: string, o: { vistaPrevia?: boolean; responderA?: string } = {}, env: Env = process.env) {
  const to = numero(para)
  if (!texto?.trim()) throw new Error('WhatsApp: el mensaje está vacío.')
  if (texto.length > 4096) throw new Error('WhatsApp: el mensaje tiene más de 4.096 caracteres.')
  return mandar(env, { to, type: 'text', text: { body: texto, preview_url: !!o.vistaPrevia }, ...(o.responderA ? { context: { message_id: String(o.responderA).slice(0, 200) } } : {}) })
}

/**
 * Manda una plantilla aprobada por Meta (sirve fuera de las 24 horas). `parametros` llena los espacios del cuerpo:
 * una lista para {{1}}, {{2}}… o un objeto { nombre: 'Ana' } para plantillas con espacios con nombre.
 */
export async function enviarPlantilla(para: string, nombre: string, o: { idioma?: string; parametros?: string[] | Record<string, string> } = {}, env: Env = process.env) {
  const to = numero(para)
  if (!/^[a-z0-9_]{1,512}$/.test(nombre ?? '')) throw new Error('WhatsApp: el nombre de la plantilla va en minúsculas, números y guion bajo (como en WhatsApp Manager).')
  const idioma = o.idioma ?? 'es'
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(idioma)) throw new Error('WhatsApp: el idioma de la plantilla va como es, es_CL o en_US.')
  const p = o.parametros
  const lista = Array.isArray(p) ? p.map((text) => ({ type: 'text', text })) : p ? Object.entries(p).map(([parameter_name, text]) => ({ type: 'text', parameter_name, text })) : []
  if (lista.some((x) => typeof x.text !== 'string' || !x.text.trim() || x.text.length > 1024)) throw new Error('WhatsApp: cada dato de la plantilla tiene que tener texto (1.024 caracteres como máximo).')
  return mandar(env, { to, type: 'template', template: { name: nombre, language: { code: idioma }, ...(lista.length ? { components: [{ type: 'body', parameters: lista }] } : {}) } })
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
  const mio = env.WHATSAPP_TOKEN_VERIFICACION?.trim()
  const challenge = v('hub.challenge')
  if (!mio || v('hub.mode') !== 'subscribe' || !iguales(v('hub.verify_token'), mio) || !challenge || challenge.length > 200) return { estado: 403, cuerpo: '' }
  return { estado: 200, cuerpo: challenge }
}

/**
 * Revisa la cabecera X-Hub-Signature-256 («sha256=<hex>»): HMAC-SHA256 del cuerpo tal como llegó, con el secreto de tu
 * app. Usa el cuerpo crudo: si lo conviertes a objeto y de vuelta a texto, la firma ya no calza.
 */
export function verificarFirma(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): boolean {
  const secreto = env.WHATSAPP_SECRETO_APP?.trim()
  if (!secreto) throw new Error('WhatsApp: falta WHATSAPP_SECRETO_APP en .env para revisar los avisos (Meta for Developers > tu app > App settings > Basic > App secret).')
  const h = Array.isArray(cabecera) ? cabecera[0] : cabecera
  const m = /^sha256=([a-f0-9]{64})$/i.exec(String(h ?? '').trim())
  if (!m) return false
  const esperada = createHmac('sha256', secreto).update(crudo).digest()
  return timingSafeEqual(esperada, Buffer.from(m[1]!.toLowerCase(), 'hex'))
}

export interface MensajeRecibido {
  /** id del mensaje (wamid…): guárdalo para no procesar dos veces el mismo. */
  id: string
  /** Número de quien escribe; puede faltar si la persona usa nombre de usuario: entonces usa `usuarioId`. */
  de?: string
  usuarioId?: string
  nombre?: string
  fecha: Date
  tipo: string
  texto?: string
  /** El número de tu negocio que lo recibió. */
  numeroId?: string
}
export interface EstadoRecibido { id: string; estado: string; para?: string; fecha: Date }

interface Cuerpo {
  object?: string
  entry?: { changes?: { field?: string; value?: { metadata?: { phone_number_id?: string }; contacts?: { wa_id?: string; user_id?: string; profile?: { name?: string } }[]; messages?: { id?: string; from?: string; from_user_id?: string; timestamp?: string; type?: string; text?: { body?: string }; button?: { text?: string }; interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } } }[]; statuses?: { id?: string; status?: string; recipient_id?: string; timestamp?: string }[] } }[] }[]
}

/**
 * Lee un aviso del webhook (POST): primero revisa la firma y, si no calza, lanza un error (responde 401 y no lo uses).
 * Devuelve los mensajes nuevos y los cambios de estado (enviado, entregado, leído, fallido) de lo que mandaste.
 */
export function leerAviso(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): { mensajes: MensajeRecibido[]; estados: EstadoRecibido[] } {
  if (!verificarFirma(crudo, cabecera, env)) throw new Error('WhatsApp: la firma del aviso no calza. No lo uses: puede ser falso.')
  let j: Cuerpo
  try {
    j = JSON.parse(typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')) as Cuerpo
  } catch {
    throw new Error('WhatsApp: el aviso no es JSON.')
  }
  const mensajes: MensajeRecibido[] = []
  const estados: EstadoRecibido[] = []
  if (j.object !== 'whatsapp_business_account') return { mensajes, estados }
  const fecha = (t?: string) => new Date(Number(t ?? 0) * 1000)
  for (const e of j.entry ?? [])
    for (const c of e.changes ?? []) {
      const v = c.value
      if (c.field !== 'messages' || !v) continue
      for (const m of v.messages ?? []) {
        if (!m.id) continue
        const contacto = v.contacts?.find((x) => (m.from && x.wa_id === m.from) || (m.from_user_id && x.user_id === m.from_user_id)) ?? v.contacts?.[0]
        const texto = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title
        mensajes.push({ id: m.id, de: m.from, usuarioId: m.from_user_id, nombre: contacto?.profile?.name, fecha: fecha(m.timestamp), tipo: m.type ?? 'desconocido', ...(texto !== undefined ? { texto } : {}), numeroId: v.metadata?.phone_number_id })
      }
      for (const s of v.statuses ?? []) if (s.id && s.status) estados.push({ id: s.id, estado: s.status, para: s.recipient_id, fecha: fecha(s.timestamp) })
    }
  return { mensajes, estados }
}
