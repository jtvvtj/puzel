/**
 * Gmail (API de Gmail, https://developers.google.com/workspace/gmail/api/guides/sending): mandar correos desde TU
 * cuenta de Gmail o de Google Workspace, como si los escribieras tú. Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: las claves nunca deben llegar al navegador.
 *
 *   import { enviarCorreo } from './conexiones/gmail.ts'
 *   await enviarCorreo({ para: 'cliente@correo.cl', asunto: 'Tu pedido', texto: 'Gracias por tu compra' })
 *
 * Dos formas de entrar (se elige sola según las claves que pongas):
 * 1. Permiso de tu cuenta (OAuth, la recomendada: sirve para @gmail.com y para Workspace). Autorizas una vez tu propia
 *    app de Google Cloud con el permiso «gmail.send» (solo mandar, no leer) y guardas el «token de refresco»; con él el
 *    módulo pide un permiso de una hora en https://oauth2.googleapis.com/token cada vez que hace falta
 *    (https://developers.google.com/identity/protocols/oauth2/web-server#offline).
 *    Claves: GMAIL_CLIENTE_ID, GMAIL_CLIENTE_SECRETO y GMAIL_TOKEN_REFRESCO.
 * 2. Cuenta de servicio con delegación en todo el dominio (solo Google Workspace, no @gmail.com): quien administra
 *    Workspace autoriza la cuenta de servicio en la Consola de administración con el permiso gmail.send, y la app manda
 *    como cualquier persona del dominio sin que nadie apriete «Permitir»
 *    (https://developers.google.com/identity/protocols/oauth2/service-account#delegatingauthority).
 *    Claves: GMAIL_CUENTA_SERVICIO_CORREO y GMAIL_CUENTA_SERVICIO_LLAVE (si están, se usa esta forma).
 * En las dos: GMAIL_REMITENTE = el correo que manda.
 *
 * Revisado 2026-12-21:
 * - gmail.send es un permiso «sensible»: mientras tu app de Google Cloud esté en estado «Prueba», el token de refresco
 *   vence a los 7 días (https://developers.google.com/identity/protocols/oauth2#expiration). Para que dure, pásala a
 *   «En producción»; para que la usen otras personas, Google pide verificar la app. Hay un tope de 100 tokens de
 *   refresco por cuenta y por app: si sacas uno nuevo, el más viejo deja de servir.
 * - Límites: la API no cobra en el nivel estándar (https://developers.google.com/workspace/gmail/api/reference/quota);
 *   hasta 500 destinatarios por correo. Workspace: 2.000 correos al día por persona (500 en cuentas de prueba)
 *   (https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace). Cuántos al día en
 *   una cuenta @gmail.com: pendiente de confirmar en la documentación oficial.
 */
import { createHash, createPrivateKey, randomBytes, sign } from 'node:crypto'

type Env = Record<string, string | undefined>

const ALCANCE = 'https://www.googleapis.com/auth/gmail.send'
const CORREO = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/

/** Para probar con un servidor de mentira se acepta GMAIL_URL, pero solo en este computador. */
export function direcciones(env: Env = process.env) {
  const u = env.GMAIL_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return { token: `${u}/token`, api: u }
  return { token: 'https://oauth2.googleapis.com/token', api: 'https://gmail.googleapis.com' }
}

function remitente(env: Env) {
  const r = env.GMAIL_REMITENTE?.trim()
  if (!r) throw new Error('Gmail: falta GMAIL_REMITENTE en .env (el correo de Gmail o Workspace que manda los correos).')
  if (!CORREO.test(r)) throw new Error('Gmail: GMAIL_REMITENTE no parece un correo (ejemplo: ventas@mitienda.cl).')
  return r
}

/** Forma 2: la llave de la cuenta de servicio (como en Google Sheets, pero con «sub» = quien manda). */
function cuentaServicio(env: Env) {
  const correo = env.GMAIL_CUENTA_SERVICIO_CORREO?.trim()
  if (!correo) return null
  if (!/^[^\s@]+@[^\s@]+\.iam\.gserviceaccount\.com$/.test(correo)) throw new Error('Gmail: GMAIL_CUENTA_SERVICIO_CORREO no parece el correo de una cuenta de servicio (termina en .iam.gserviceaccount.com).')
  const cruda = env.GMAIL_CUENTA_SERVICIO_LLAVE
  if (!cruda?.trim()) throw new Error('Gmail: falta GMAIL_CUENTA_SERVICIO_LLAVE en .env (el «private_key» del archivo JSON de la llave, en una línea con \\n).')
  const pem = cruda.trim().replace(/^"|"$/g, '').replace(/\\n/g, '\n')
  let llave: ReturnType<typeof createPrivateKey>
  try {
    llave = createPrivateKey(pem)
  } catch {
    // nunca se muestra la llave: solo qué revisar
    throw new Error('Gmail: GMAIL_CUENTA_SERVICIO_LLAVE no es una llave válida. Copia el «private_key» completo del archivo JSON, desde «BEGIN PRIVATE KEY» hasta «END PRIVATE KEY»\\n, entre comillas dobles.')
  }
  return { correo, llave, huella: createHash('sha256').update(pem).digest('hex').slice(0, 16) }
}

const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url')
const guardados = new Map<string, { token: string; hasta: number }>()

/** Permiso de una hora para la API (se recuerda hasta un minuto antes de vencer). */
async function permiso(env: Env): Promise<string> {
  const de = remitente(env)
  const b = direcciones(env)
  const cs = cuentaServicio(env)
  let cuerpo: URLSearchParams
  let id: string
  if (cs) {
    id = `${b.token}|cs|${cs.correo}|${cs.huella}|${de}`
    const ahora = Math.floor(Date.now() / 1000)
    const sinFirma = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: cs.correo, sub: de, scope: ALCANCE, aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 })}`
    cuerpo = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${sinFirma}.${sign('sha256', Buffer.from(sinFirma), cs.llave).toString('base64url')}` })
  } else {
    const cliente = env.GMAIL_CLIENTE_ID?.trim()
    const secreto = env.GMAIL_CLIENTE_SECRETO?.trim()
    const refresco = env.GMAIL_TOKEN_REFRESCO?.trim()
    if (!cliente) throw new Error('Gmail: falta GMAIL_CLIENTE_ID en .env (el «ID de cliente» OAuth de tu proyecto en Google Cloud, termina en .apps.googleusercontent.com).')
    if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(cliente)) throw new Error('Gmail: GMAIL_CLIENTE_ID no se ve bien: termina en .apps.googleusercontent.com.')
    if (!secreto) throw new Error('Gmail: falta GMAIL_CLIENTE_SECRETO en .env (el «secreto del cliente» OAuth, junto al ID de cliente en Google Cloud).')
    if (!refresco) throw new Error('Gmail: falta GMAIL_TOKEN_REFRESCO en .env (se saca una vez autorizando tu cuenta; mira la explicación de esta clave).')
    id = `${b.token}|oauth|${cliente}|${createHash('sha256').update(refresco).digest('hex').slice(0, 16)}`
    cuerpo = new URLSearchParams({ client_id: cliente, client_secret: secreto, refresh_token: refresco, grant_type: 'refresh_token' })
  }
  const g = guardados.get(id)
  if (g && g.hasta > Date.now()) return g.token
  const r = await fetch(b.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: cuerpo.toString(), signal: AbortSignal.timeout(15_000) })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string } | null
  if (!j?.access_token) {
    const e = j?.error
    if (cs) {
      if (e === 'unauthorized_client') throw new Error('Gmail: la cuenta de servicio no está autorizada en tu dominio. En la Consola de administración de Workspace > Seguridad > Control de acceso y datos > Controles de API > Delegación de todo el dominio, agrega su ID de cliente con el permiso https://www.googleapis.com/auth/gmail.send (puede tardar hasta 24 horas). Las cuentas @gmail.com no permiten esto: usa la forma OAuth.')
      if (e === 'invalid_grant') throw new Error('Gmail: Google no aceptó la llave de la cuenta de servicio o el remitente. Revisa la hora de este computador, que GMAIL_CUENTA_SERVICIO_LLAVE sea del mismo archivo JSON que el correo, y que GMAIL_REMITENTE sea una persona de tu dominio de Workspace.')
    } else {
      if (e === 'invalid_grant') throw new Error('Gmail: el token de refresco ya no sirve (venció, lo quitaste o sacaste más de 100). Si tu app de Google Cloud está en estado «Prueba», vence a los 7 días: pásala a «En producción» y saca otro GMAIL_TOKEN_REFRESCO.')
      if (e === 'invalid_client') throw new Error('Gmail: Google no reconoce GMAIL_CLIENTE_ID o GMAIL_CLIENTE_SECRETO. Cópialos otra vez desde Google Cloud > APIs y servicios > Credenciales.')
      if (e === 'unauthorized_client') throw new Error('Gmail: el token de refresco se sacó con otro ID de cliente. Sácalo de nuevo con el mismo GMAIL_CLIENTE_ID.')
    }
    if (e === 'invalid_scope') throw new Error('Gmail: falta el permiso https://www.googleapis.com/auth/gmail.send. Vuelve a autorizar pidiendo ese permiso.')
    throw new Error(`Gmail: no se pudo entrar a Google (${r.status}): ${e ?? 'respuesta inesperada'}.`)
  }
  guardados.set(id, { token: j.access_token, hasta: Date.now() + (Math.min(j.expires_in ?? 3600, 3600) - 60) * 1000 })
  return j.access_token
}

export interface Correo {
  para: string | string[]
  cc?: string | string[]
  asunto: string
  texto?: string
  html?: string
  responderA?: string
  /** Nombre que ve quien recibe junto a tu correo («Pastelería Ana»). */
  nombre?: string
}

/** Texto con tildes en una cabecera (RFC 2047). Sin saltos de línea: así nadie puede colar cabeceras. */
function cabecera(v: string) {
  if (/[\r\n]/.test(v)) throw new Error('Gmail: el asunto, el nombre y los correos no pueden tener saltos de línea.')
  return /^[\x20-\x7e]*$/.test(v) ? v : `=?UTF-8?B?${Buffer.from(v, 'utf8').toString('base64')}?=`
}
const lineas = (b: string) => b.replace(/.{1,76}/g, '$&\r\n')
const parte = (tipo: string, cuerpo: string) => `Content-Type: ${tipo}; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${lineas(Buffer.from(cuerpo, 'utf8').toString('base64'))}`

function lista(x: string | string[] | undefined, nombre: string): string[] {
  const l = (Array.isArray(x) ? x : x ? [x] : []).map((c) => String(c).trim())
  for (const c of l) if (!CORREO.test(c) || /[\r\n]/.test(c)) throw new Error(`Gmail: «${c.slice(0, 80)}» en ${nombre} no parece un correo.`)
  return l
}

/** Arma el correo en formato RFC 2822 (lo que pide la API, en base64url). */
export function armarCorreo(c: Correo, de: string): string {
  const para = lista(c.para, 'para')
  const cc = lista(c.cc, 'cc')
  if (!para.length) throw new Error('Gmail: falta a quién mandar el correo (para).')
  if (para.length + cc.length > 500) throw new Error('Gmail: un correo puede ir a 500 personas como máximo.')
  if (!c.asunto?.trim() || c.asunto.length > 300) throw new Error('Gmail: el asunto está vacío o tiene más de 300 letras.')
  if (!c.texto && !c.html) throw new Error('Gmail: el correo necesita texto o html.')
  if (c.responderA !== undefined) lista(c.responderA, 'responderA')
  const nombre = c.nombre?.trim()
  if (nombre && (nombre.length > 100 || /["<>]/.test(nombre))) throw new Error('Gmail: el nombre del remitente tiene más de 100 letras o comillas.')
  const h = [
    `From: ${nombre ? `"${cabecera(nombre)}" <${de}>` : de}`,
    `To: ${para.join(', ')}`,
    ...(cc.length ? [`Cc: ${cc.join(', ')}`] : []),
    ...(c.responderA ? [`Reply-To: ${c.responderA.trim()}`] : []),
    `Subject: ${cabecera(c.asunto.trim())}`,
    'MIME-Version: 1.0',
  ]
  let cuerpo: string
  if (c.texto && c.html) {
    const limite = `puzel-${randomBytes(12).toString('hex')}`
    cuerpo = `${h.join('\r\n')}\r\nContent-Type: multipart/alternative; boundary="${limite}"\r\n\r\n--${limite}\r\n${parte('text/plain', c.texto)}--${limite}\r\n${parte('text/html', c.html)}--${limite}--\r\n`
  } else cuerpo = `${h.join('\r\n')}\r\n${c.html ? parte('text/html', c.html) : parte('text/plain', c.texto!)}`
  // tope propio de Puzel (sin adjuntos un correo no debería pesar más)
  if (cuerpo.length > 5_000_000) throw new Error('Gmail: el correo pesa más de 5 MB. Acórtalo o manda un enlace.')
  return cuerpo
}

/** Manda un correo desde GMAIL_REMITENTE. Devuelve el id del mensaje y de la conversación en Gmail. */
export async function enviarCorreo(c: Correo, env: Env = process.env): Promise<{ id: string; hiloId?: string }> {
  const de = remitente(env)
  const crudo = armarCorreo(c, de)
  const token = await permiso(env)
  const r = await fetch(`${direcciones(env).api}/gmail/v1/users/me/messages/send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ raw: Buffer.from(crudo, 'utf8').toString('base64url') }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { id?: string; threadId?: string; error?: { code?: number; message?: string; status?: string; errors?: { reason?: string }[] } } | null
  const estado = typeof j?.error?.code === 'number' ? j.error.code : r.status
  const msg = j?.error?.message ?? ''
  const motivo = j?.error?.errors?.[0]?.reason ?? ''
  if (estado === 429 || /rateLimitExceeded|dailyLimitExceeded|userRateLimitExceeded|quotaExceeded/.test(motivo)) throw new Error('Gmail: llegaste al límite de envíos de Google (por minuto o por día). Espera y vuelve a intentar; Workspace permite 2.000 correos al día por persona.')
  if (estado === 403 && /has not been used|is disabled|SERVICE_DISABLED/i.test(msg)) throw new Error('Gmail: la API de Gmail no está activada en tu proyecto. Actívala en Google Cloud, en «APIs y servicios» > «Biblioteca».')
  if (estado === 403) throw new Error('Gmail: Google no dio permiso para mandar. Revisa que autorizaste el permiso gmail.send (y, con cuenta de servicio, la delegación en la Consola de administración).')
  if (estado === 401) throw new Error('Gmail: Google no aceptó el permiso. Vuelve a sacar GMAIL_TOKEN_REFRESCO.')
  if (estado === 400) throw new Error(`Gmail: Google dice que el correo está mal armado (¿direcciones válidas?): ${msg || 'sin detalle'}`)
  if (!r.ok || !j || j.error || !j.id) throw new Error(`Gmail respondió con un problema (${estado}): ${msg || 'respuesta inesperada'}`)
  return { id: j.id, hiloId: j.threadId }
}
