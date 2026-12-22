/**
 * SMS y WhatsApp con Twilio (https://www.twilio.com/docs/messaging/api/message-resource). Lo agregó Puzel desde la Tienda
 * de conexiones. Va en el servidor de tu app: el Auth Token nunca debe llegar al navegador.
 *
 *   import { enviarSms, enviarWhatsapp, verificarFirma } from './conexiones/twilio.ts'
 *   await enviarSms({ para: '+56912345678', texto: 'Tu código es 123456' })
 *   if (!verificarFirma(req.headers, 'https://tu.app/api/twilio', parametrosDelFormulario)) return res.status(403).end()
 *
 * Claves en .env: TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN (obligatorias: console.twilio.com, en «Account Info»),
 * TWILIO_FROM (obligatoria: tu número de Twilio, como +15551234567) y TWILIO_WHATSAPP_FROM (opcional: el número de
 * WhatsApp; para probar, el del Sandbox de Twilio, +14155238886, después de mandarle «join <tu código>»).
 *
 * Probar SIN gastar ni mandar nada de verdad: usa las credenciales de prueba de tu cuenta (Admin → Account management →
 * API keys & tokens → Test credentials) con TWILIO_FROM=+15005550006, el número «mágico» válido que publica Twilio
 * (https://www.twilio.com/docs/iam/test-credentials). Con ellas solo funciona mandar SMS; consultar un mensaje da 403.
 * Cuenta de prueba (revisado 2026-12-21): 30 días con unidades gratis (100 SMS, 100 WhatsApp) y solo a números que
 * verificaste. El Sandbox de WhatsApp dura 3 días desde que te uniste; fuera de las 24 h desde el último mensaje de la
 * persona, WhatsApp solo deja mandar plantillas aprobadas. Si te pasas del límite de llamadas simultáneas, Twilio responde 429.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
type Cabeceras = Headers | Record<string, string | string[] | undefined>
const VERSION = '/2010-04-01'

/** Para probar con un servidor de mentira se acepta TWILIO_URL, pero solo en este computador. */
function base(env: Env) {
  const u = env.TWILIO_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return u
  return 'https://api.twilio.com'
}

function cuenta(env: Env) {
  const sid = env.TWILIO_ACCOUNT_SID?.trim()
  const token = env.TWILIO_AUTH_TOKEN?.trim()
  if (!sid || !token) throw new Error('Twilio: faltan TWILIO_ACCOUNT_SID y TWILIO_AUTH_TOKEN en .env (están en console.twilio.com, en «Account Info»).')
  if (!/^AC[0-9a-fA-F]{32}$/.test(sid)) throw new Error('Twilio: TWILIO_ACCOUNT_SID empieza con AC y sigue con 32 letras y números. Cópialo de nuevo.')
  return { sid, token }
}

interface RespuestaMensaje { sid?: string; status?: string | number; to?: string; from?: string; num_segments?: string; error_code?: number | null; error_message?: string | null; code?: number; message?: string; more_info?: string }

async function llamar(metodo: 'GET' | 'POST', ruta: string, cuerpo: URLSearchParams | undefined, env: Env): Promise<RespuestaMensaje> {
  const { sid, token } = cuenta(env)
  let r: Response
  try {
    r = await fetch(`${base(env)}${VERSION}/Accounts/${sid}${ruta}`, {
      method: metodo,
      headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`, ...(cuerpo ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
      ...(cuerpo ? { body: cuerpo.toString() } : {}),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (e) {
    throw new Error(`Twilio: no se pudo conectar (${(e as Error).name === 'TimeoutError' ? 'tardó más de 15 segundos' : 'revisa tu internet'}).`)
  }
  const j = (await r.json().catch(() => null)) as RespuestaMensaje | null
  if (r.status === 429 || j?.status === 429) throw new Error('Twilio: llegaste al límite de llamadas al mismo tiempo (429). Espera un momento y prueba de nuevo.')
  if (r.status === 401 || j?.status === 401) throw new Error('Twilio: TWILIO_ACCOUNT_SID o TWILIO_AUTH_TOKEN no calzan (401). Revísalos en console.twilio.com.')
  if (r.status === 403 || j?.status === 403) throw new Error('Twilio: no tienes permiso para esto (403). Con las credenciales de prueba solo se puede mandar SMS.')
  if (!r.ok || !j?.sid) throw new Error(`Twilio no lo hizo (${j?.code ?? r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}

export interface Mensaje {
  /** Número en formato internacional, con + y código de país: +56912345678. */
  para: string
  /** Hasta 1600 caracteres. Un SMS largo se cobra por partes. */
  texto: string
  /** Dirección https a la que Twilio avisa cómo va el mensaje (enviado, entregado, falló). */
  avisarA?: string
}
export interface Enviado { sid: string; estado: string; partes?: number }

const NUMERO = /^\+[1-9]\d{6,14}$/
async function enviar(m: Mensaje, desde: string, prefijo: '' | 'whatsapp:', env: Env): Promise<Enviado> {
  cuenta(env)
  const para = m.para?.replace(/[\s()-]/g, '') ?? ''
  if (!NUMERO.test(para)) throw new Error('Twilio: el número va en formato internacional, con + y el código del país (por ejemplo +56912345678).')
  if (!m.texto?.trim()) throw new Error('Twilio: el mensaje necesita texto.')
  if (m.texto.length > 1600) throw new Error('Twilio: el mensaje tiene más de 1600 caracteres. Acórtalo.')
  if (m.avisarA && !/^https:\/\/\S+$/.test(m.avisarA)) throw new Error('Twilio: la dirección de avisos tiene que ser https.')
  const cuerpo = new URLSearchParams({ To: `${prefijo}${para}`, From: `${prefijo}${desde}`, Body: m.texto, ...(m.avisarA ? { StatusCallback: m.avisarA } : {}) })
  const j = await llamar('POST', '/Messages.json', cuerpo, env)
  return { sid: j.sid!, estado: String(j.status ?? ''), ...(j.num_segments ? { partes: Number(j.num_segments) } : {}) }
}

function desde(valor: string | undefined, nombre: string) {
  const d = valor?.trim().replace(/^whatsapp:/, '')
  if (!d) throw new Error(`Twilio: falta ${nombre} en .env (tu número de Twilio, como +15551234567).`)
  if (!NUMERO.test(d)) throw new Error(`Twilio: ${nombre} va en formato internacional, con + y el código del país.`)
  return d
}

/** Manda un SMS desde TWILIO_FROM. */
export async function enviarSms(m: Mensaje, env: Env = process.env): Promise<Enviado> {
  cuenta(env)
  return enviar(m, desde(env.TWILIO_FROM, 'TWILIO_FROM'), '', env)
}

/** Manda un WhatsApp desde TWILIO_WHATSAPP_FROM (para probar: el Sandbox, +14155238886). */
export async function enviarWhatsapp(m: Mensaje, env: Env = process.env): Promise<Enviado> {
  cuenta(env)
  return enviar(m, desde(env.TWILIO_WHATSAPP_FROM, 'TWILIO_WHATSAPP_FROM'), 'whatsapp:', env)
}

/** Cómo va un mensaje (queued, sent, delivered, failed…). No funciona con las credenciales de prueba. */
export async function estadoMensaje(sid: string, env: Env = process.env): Promise<Enviado & { error?: string }> {
  if (!/^(SM|MM)[0-9a-fA-F]{32}$/.test(sid)) throw new Error('Twilio: el id del mensaje empieza con SM o MM y sigue con 32 letras y números.')
  const j = await llamar('GET', `/Messages/${sid}.json`, undefined, env)
  return { sid: j.sid!, estado: String(j.status ?? ''), ...(j.error_message ? { error: `${j.error_code}: ${j.error_message}` } : {}) }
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
function token(env: Env) {
  const t = env.TWILIO_AUTH_TOKEN?.trim()
  if (!t) throw new Error('Twilio: falta TWILIO_AUTH_TOKEN en .env para revisar la firma (está en console.twilio.com, «Account Info»).')
  return t
}
const firmar = (texto: string, clave: string) => createHmac('sha1', clave).update(texto, 'utf8').digest('base64')

/**
 * ¿El aviso (SMS o WhatsApp que llegó, estado de un mensaje) viene de Twilio? Revisa X-Twilio-Signature: HMAC-SHA1 con
 * TWILIO_AUTH_TOKEN, en Base64, sobre la dirección completa + cada parámetro del formulario (ordenados por nombre, nombre
 * y valor pegados, sin separadores).
 * `url`: la dirección EXACTA que pusiste en Twilio (con https, puerto si lo pusiste, y lo que va después del ?); detrás
 * de un proxy, la de afuera, no la interna. `parametros`: el formulario ya leído. Si es false, responde 403.
 */
export function verificarFirma(cabeceras: Cabeceras, url: string, parametros: URLSearchParams | Record<string, string>, env: Env = process.env): boolean {
  const clave = token(env)
  const firma = cabecera(cabeceras, 'x-twilio-signature')
  if (!firma || !url) return false
  const pares = (parametros instanceof URLSearchParams ? [...parametros.entries()] : Object.entries(parametros)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return iguales(firma, firmar(url + pares.map(([k, v]) => k + v).join(''), clave))
}

/**
 * Lo mismo para avisos con cuerpo JSON: Twilio agrega `bodySHA256` (SHA-256 del cuerpo, en hexadecimal) a la dirección y
 * firma solo la dirección. Revisa las dos cosas. `cuerpoCrudo`: el cuerpo TAL CUAL llegó.
 */
export function verificarFirmaJson(cabeceras: Cabeceras, url: string, cuerpoCrudo: string, env: Env = process.env): boolean {
  const clave = token(env)
  const firma = cabecera(cabeceras, 'x-twilio-signature')
  let huella: string | null
  try {
    huella = new URL(url).searchParams.get('bodySHA256')
  } catch {
    return false
  }
  if (!firma || !huella) return false
  const hashOk = iguales(huella.toLowerCase(), createHash('sha256').update(cuerpoCrudo, 'utf8').digest('hex'))
  const firmaOk = iguales(firma, firmar(url, clave))
  return hashOk && firmaOk
}
