/**
 * Google de mentira sobre el arnés: el servidor de permisos (POST /token) con las dos formas que usa el módulo —token de
 * refresco (grant_type=refresh_token) y JWT de cuenta de servicio con delegación («sub»), revisando de verdad la firma
 * RS256— y la API de Gmail (POST /gmail/v1/users/me/messages/send, que decodifica el correo «raw»). Las respuestas
 * imitan las de la documentación oficial; los errores van con el formato de Google.
 */
import { createPublicKey, generateKeyPairSync, randomBytes, verify } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const REMITENTE = 'ventas@pasteleria-ana.cl'
export const CLIENTE_ID = '123456789012-falso.apps.googleusercontent.com'
export const CLIENTE_SECRETO = 'secreto-cliente-falso'
export const REFRESCO_FALSO = '1//refresco-falso-para-pruebas'
export const CUENTA_SERVICIO = 'correos@proyecto-prueba.iam.gserviceaccount.com'

export interface Llaves { privada: string; publica: string }
/** Llave RSA nueva para cada prueba (nunca una real). */
export function llavesDePrueba(): Llaves {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  return { privada: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), publica: publicKey.export({ type: 'spki', format: 'pem' }).toString() }
}

const errorGoogle = (code: number, message: string, status: string, reason?: string) => ({ error: { code, message, status, ...(reason ? { errors: [{ message, domain: 'global', reason }] } : {}) } })

export function montarFalso(s: Servicios, llaves: Llaves = llavesDePrueba()) {
  const pub = createPublicKey(llaves.publica)
  const tokens = new Set<string>()
  const estado = {
    /** Dominio que autorizó la delegación (si es false, responde unauthorized_client). */
    delegacionAutorizada: true,
    refrescoRevocado: false,
    limite: false,
    apiApagada: false,
    enviados: [] as { crudo: string; cabeceras: Record<string, string>; cuerpo: string }[],
  }
  const nuevo = () => {
    const access_token = `ya29.falso-${randomBytes(12).toString('hex')}`
    tokens.add(access_token)
    return { access_token, expires_in: 3599, scope: 'https://www.googleapis.com/auth/gmail.send', token_type: 'Bearer' }
  }
  s.extra['POST /token'] = (cuerpo: unknown) => {
    const p = new URLSearchParams(String(cuerpo ?? ''))
    const g = p.get('grant_type')
    if (g === 'refresh_token') {
      if (p.get('client_id') !== CLIENTE_ID || p.get('client_secret') !== CLIENTE_SECRETO) return { error: 'invalid_client', error_description: 'The OAuth client was not found.' }
      if (p.get('refresh_token') !== REFRESCO_FALSO || estado.refrescoRevocado) return { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }
      return nuevo()
    }
    if (g !== 'urn:ietf:params:oauth:grant-type:jwt-bearer') return { error: 'unsupported_grant_type', error_description: 'Invalid grant_type' }
    const [h = '', c = '', f = ''] = String(p.get('assertion') ?? '').split('.')
    const dec = (x: string) => {
      try {
        return JSON.parse(Buffer.from(x, 'base64url').toString('utf8'))
      } catch {
        return null
      }
    }
    const cab = dec(h)
    const dat = dec(c)
    if (cab?.alg !== 'RS256' || !dat) return { error: 'invalid_grant', error_description: 'Invalid JWT.' }
    if (!verify('sha256', Buffer.from(`${h}.${c}`), pub, Buffer.from(f, 'base64url'))) return { error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }
    const ahora = Math.floor(Date.now() / 1000)
    if (dat.aud !== 'https://oauth2.googleapis.com/token' || dat.exp - dat.iat > 3600 || dat.exp < ahora) return { error: 'invalid_grant', error_description: 'Invalid JWT: Token must be a short-lived token (60 minutes) and in a reasonable timeframe.' }
    if (dat.iss !== CUENTA_SERVICIO) return { error: 'invalid_grant', error_description: 'Invalid grant: account not found' }
    if (!estado.delegacionAutorizada) return { error: 'unauthorized_client', error_description: 'Client is unauthorized to retrieve access tokens using this method, or client not authorized for any of the scopes requested.' }
    if (dat.sub !== REMITENTE) return { error: 'invalid_grant', error_description: 'Invalid email or User ID' }
    if (dat.scope !== 'https://www.googleapis.com/auth/gmail.send') return { error: 'invalid_scope', error_description: 'Invalid OAuth scope.' }
    return nuevo()
  }
  s.extra['POST /gmail/v1/users/me/messages/send'] = (c: { raw?: string }) => {
    const a = String(s.llamadas.at(-1)?.h.authorization ?? '')
    if (!a.startsWith('Bearer ') || !tokens.has(a.slice(7))) return errorGoogle(401, 'Request had invalid authentication credentials.', 'UNAUTHENTICATED')
    if (estado.apiApagada) return errorGoogle(403, 'Gmail API has not been used in project 123 before or it is disabled.', 'PERMISSION_DENIED')
    if (estado.limite) return errorGoogle(429, 'User-rate limit exceeded.', 'RESOURCE_EXHAUSTED', 'rateLimitExceeded')
    if (!c?.raw || /[+/=]/.test(c.raw)) return errorGoogle(400, "Invalid value for ByteString: 'raw' must be base64url", 'INVALID_ARGUMENT')
    const crudo = Buffer.from(c.raw, 'base64url').toString('utf8')
    const [cab = '', ...resto] = crudo.split('\r\n\r\n')
    const cabeceras: Record<string, string> = {}
    for (const l of cab.split('\r\n')) {
      const i = l.indexOf(':')
      if (i > 0) cabeceras[l.slice(0, i).toLowerCase()] = l.slice(i + 1).trim()
    }
    if (!cabeceras.to) return errorGoogle(400, 'Invalid To header', 'INVALID_ARGUMENT', 'invalidArgument')
    estado.enviados.push({ crudo, cabeceras, cuerpo: resto.join('\r\n\r\n') })
    return { id: randomBytes(8).toString('hex'), threadId: randomBytes(8).toString('hex'), labelIds: ['SENT'] }
  }
  const base = { GMAIL_REMITENTE: REMITENTE, GMAIL_URL: s.url }
  return {
    estado,
    llaves,
    /** Forma 1: permiso de la cuenta (OAuth con token de refresco). */
    env: { ...base, GMAIL_CLIENTE_ID: CLIENTE_ID, GMAIL_CLIENTE_SECRETO: CLIENTE_SECRETO, GMAIL_TOKEN_REFRESCO: REFRESCO_FALSO } as Record<string, string>,
    /** Forma 2: cuenta de servicio con delegación (Workspace). */
    envServicio: { ...base, GMAIL_CUENTA_SERVICIO_CORREO: CUENTA_SERVICIO, GMAIL_CUENTA_SERVICIO_LLAVE: llaves.privada.replace(/\n/g, '\\n') } as Record<string, string>,
  }
}
