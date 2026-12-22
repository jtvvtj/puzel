/**
 * Facebook Messenger (Send API de la plataforma de Messenger, de Meta): contestar los mensajes que le escriben a tu
 * página de Facebook y recibirlos por un webhook. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de
 * tu app: el token nunca debe llegar al navegador.
 * Documentación: https://developers.facebook.com/docs/messenger-platform/
 *
 *   import { enviarMensaje, responderVerificacion, leerAviso } from './conexiones/messenger.ts'
 *   await enviarMensaje(idDeQuienTeEscribio, 'Hola, tu pedido sale hoy')   // dentro de las 24 horas
 *   await enviarMensaje(id, 'Te escribe Ana, de la tienda', { tipo: 'agente' })   // persona real, hasta 7 días
 *
 * Recibir mensajes (webhook): en tu servidor, una ruta como /api/messenger.
 *   GET  → const r = responderVerificacion(parametrosDeLaUrl); responde r.estado con el texto r.cuerpo.
 *   POST → lee el cuerpo SIN convertirlo (texto o bytes crudos) y llama leerAviso(crudo, cabecera X-Hub-Signature-256).
 *          Si la firma no calza, lanza un error: responde 401. Si calza, responde 200 rápido. Meta reintenta unas veces lo
 *          que no recibe con 200 (puede llegar dos veces: guarda los `id` ya vistos) y si falla por una hora desactiva el
 *          webhook de esa página hasta que lo vuelvas a suscribir.
 *
 * Claves en .env: MESSENGER_TOKEN_PAGINA (token de acceso de la página) y MESSENGER_PAGINA_ID (obligatorias). Para
 * recibir: MESSENGER_SECRETO_APP (App settings > Basic > App secret) y MESSENGER_TOKEN_VERIFICACION (lo inventas tú).
 * MESSENGER_VERSION (opcional) cambia la versión de la API de Meta.
 *
 * Reglas (revisado 2026-12-21, developers.facebook.com/docs/messenger-platform/send-messages):
 * - La API no cobra. Ventana normal: puedes escribirle a alguien durante 24 horas desde su último mensaje (hasta 7 días
 *   si llegó por un anuncio de «enviar mensaje»). Fuera de esa ventana solo con etiqueta y sin publicidad; la de
 *   «agente humano» (HUMAN_AGENT) deja contestar a una persona real hasta 7 días, pero pide el permiso «Human Agent» en
 *   el panel de Meta (no está en acceso estándar ni en modo desarrollo).
 * - Permisos: pages_messaging (y pages_manage_metadata para suscribir el webhook). Sin revisión de Meta («acceso
 *   estándar») solo llegan mensajes de personas con un rol en tu app o página: sirve para probar. Para clientes reales
 *   hace falta «acceso avanzado», que pide la revisión de la app de Meta (App Review) y verificar el negocio.
 * - Texto de hasta 2.000 caracteres. Los límites de envío no tienen número publicado: si pasas el límite, error 613.
 */
import { Buffer } from 'node:buffer'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>

/** Versión de la API de Meta que usan los ejemplos oficiales al revisar (2026-12-21). */
const VERSION = 'v27.0'
/** Para probar con un servidor de mentira se acepta MESSENGER_URL, pero solo en este computador. */
export function direccion(env: Env = process.env) {
  const u = env.MESSENGER_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://graph.facebook.com'
}
function version(env: Env) {
  const v = env.MESSENGER_VERSION?.trim()
  if (!v) return VERSION
  if (!/^v\d{1,3}\.\d$/.test(v)) throw new Error('Messenger: MESSENGER_VERSION va así: v27.0.')
  return v
}

interface ErrorMeta { message?: string; code?: number; error_subcode?: number }
function explicar(estado: number, e: ErrorMeta | undefined): string {
  const c = e?.code
  if (c === 190 || estado === 401) return 'Messenger no aceptó el token: revisa MESSENGER_TOKEN_PAGINA en .env (tiene que ser el token de la página, no el tuyo personal; si cambiaste tu clave de Facebook, genera otro).'
  if (c === 10 || c === 200 || estado === 403) return 'Messenger: no se pudo mandar. Lo más común: pasaron más de 24 horas desde el último mensaje de esa persona (usa { tipo: \'agente\' } si contesta una persona real), o a tu app le falta el permiso pages_messaging o el acceso avanzado.'
  if (c === 551 || c === 1545041) return 'Messenger: esa persona no está disponible para recibir mensajes ahora.'
  if (c === 613 || c === 4 || c === 32 || estado === 429) return 'Messenger: llegaste al límite de envíos de Meta. Espera un rato y manda más despacio.'
  if (c === 100) return `Messenger: Meta dice que algún dato no es válido (¿el id de la persona es de esta página?): ${e?.message ?? 'sin detalle'}`
  return `Messenger respondió con un problema (${c ?? estado}): ${e?.message ?? 'respuesta inesperada'}`
}

export interface OpcionesMensaje {
  /**
   * respuesta = contestas a un mensaje (lo normal) · aviso = mensaje tuyo sin que te escriban (también dentro de las 24
   * horas) · agente = una persona real contesta hasta 7 días después (pide el permiso Human Agent).
   */
  tipo?: 'respuesta' | 'aviso' | 'agente'
}

/** Manda un texto (máx. 2.000 caracteres) a quien le escribió a tu página. `para` es su id (PSID), el de leerAviso. */
export async function enviarMensaje(para: string, texto: string, o: OpcionesMensaje = {}, env: Env = process.env): Promise<{ id: string; para: string }> {
  if (!/^\d{5,30}$/.test(String(para ?? ''))) throw new Error('Messenger: el destinatario es el id que llega en el aviso del mensaje (solo números).')
  if (!texto?.trim()) throw new Error('Messenger: el mensaje está vacío.')
  if ([...texto].length > 2000) throw new Error('Messenger: el mensaje tiene más de 2.000 caracteres. Divídelo en varios.')
  const tipo = o.tipo ?? 'respuesta'
  if (!['respuesta', 'aviso', 'agente'].includes(tipo)) throw new Error("Messenger: el tipo va como 'respuesta', 'aviso' o 'agente'.")
  const token = env.MESSENGER_TOKEN_PAGINA?.trim()
  if (!token) throw new Error('Messenger: falta MESSENGER_TOKEN_PAGINA en .env (Meta for Developers > tu app > Messenger > configuración de la API > generar token de la página).')
  const pagina = env.MESSENGER_PAGINA_ID?.trim()
  if (!pagina || !/^\d{5,30}$/.test(pagina)) throw new Error('Messenger: falta MESSENGER_PAGINA_ID en .env (el id de tu página: en la página, «Información» > «Transparencia de la página», o junto al token en Meta for Developers).')
  const extra = tipo === 'agente' ? { messaging_type: 'MESSAGE_TAG', tag: 'HUMAN_AGENT' } : { messaging_type: tipo === 'aviso' ? 'UPDATE' : 'RESPONSE' }
  const r = await fetch(`${direccion(env)}/${version(env)}/${pagina}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ recipient: { id: para }, ...extra, message: { text: texto } }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { error?: ErrorMeta; recipient_id?: string; message_id?: string } | null
  if (!r.ok || !j || j.error) throw new Error(explicar(r.status, j?.error))
  if (!j.message_id) throw new Error('Messenger: la respuesta vino sin id de mensaje.')
  return { id: j.message_id, para: j.recipient_id ?? para }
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
  const mio = env.MESSENGER_TOKEN_VERIFICACION?.trim()
  const challenge = v('hub.challenge')
  if (!mio || v('hub.mode') !== 'subscribe' || !iguales(v('hub.verify_token'), mio) || !challenge || !/^\d{1,200}$/.test(challenge)) return { estado: 403, cuerpo: '' }
  return { estado: 200, cuerpo: challenge }
}

/**
 * Revisa la cabecera X-Hub-Signature-256 («sha256=<hex>»): HMAC-SHA256 del cuerpo tal como llegó, con el secreto de tu
 * app. Usa el cuerpo crudo: Meta firma el texto con los caracteres especiales escritos como \uXXXX; si lo conviertes a
 * objeto y de vuelta a texto, la firma ya no calza.
 */
export function verificarFirma(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): boolean {
  const secreto = env.MESSENGER_SECRETO_APP?.trim()
  if (!secreto) throw new Error('Messenger: falta MESSENGER_SECRETO_APP en .env para revisar los avisos (Meta for Developers > tu app > App settings > Basic > App secret).')
  const h = Array.isArray(cabecera) ? cabecera[0] : cabecera
  const m = /^sha256=([a-f0-9]{64})$/i.exec(String(h ?? '').trim())
  if (!m) return false
  const esperada = createHmac('sha256', secreto).update(crudo).digest()
  return timingSafeEqual(esperada, Buffer.from(m[1]!.toLowerCase(), 'hex'))
}

export interface MensajeRecibido {
  /** id del mensaje (mid): guárdalo para no procesar dos veces el mismo. */
  id: string
  /** id de quien escribe en tu página (PSID): úsalo en enviarMensaje. */
  de: string
  /** La página que lo recibió. */
  paginaId?: string
  fecha: Date
  texto?: string
}

interface Cuerpo {
  object?: string
  entry?: { id?: string; messaging?: { sender?: { id?: string }; recipient?: { id?: string }; timestamp?: number; message?: { mid?: string; text?: string; is_echo?: boolean } }[] }[]
}

/**
 * Lee un aviso del webhook (POST): primero revisa la firma y, si no calza, lanza un error (responde 401 y no lo uses).
 * Devuelve los mensajes nuevos, ordenados por hora (pueden llegar desordenados), sin los que mandó tu página.
 */
export function leerAviso(crudo: string | Uint8Array, cabecera: string | string[] | undefined | null, env: Env = process.env): { mensajes: MensajeRecibido[] } {
  if (!verificarFirma(crudo, cabecera, env)) throw new Error('Messenger: la firma del aviso no calza. No lo uses: puede ser falso.')
  let j: Cuerpo
  try {
    j = JSON.parse(typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')) as Cuerpo
  } catch {
    throw new Error('Messenger: el aviso no es JSON.')
  }
  const mensajes: MensajeRecibido[] = []
  if (j.object !== 'page') return { mensajes }
  for (const e of j.entry ?? [])
    for (const m of e.messaging ?? []) {
      const de = m.sender?.id
      if (!m.message?.mid || !de || m.message.is_echo || de === e.id) continue
      mensajes.push({ id: m.message.mid, de, paginaId: m.recipient?.id ?? e.id, fecha: new Date(Number(m.timestamp ?? 0)), ...(m.message.text !== undefined ? { texto: m.message.text } : {}) })
    }
  mensajes.sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
  return { mensajes }
}
