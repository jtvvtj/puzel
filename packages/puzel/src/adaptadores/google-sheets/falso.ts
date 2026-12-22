/**
 * Google de mentira sobre el arnés: el servidor de permisos (POST /token, revisa de verdad la firma RS256 del JWT con la
 * llave pública) y la API de Sheets v4 (leer y agregar filas en hojas guardadas en memoria). Las respuestas imitan las de
 * la documentación oficial; los errores van con el formato de Google ({ error: { code, message, status } }).
 */
import { createPublicKey, generateKeyPairSync, randomBytes, verify } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const CORREO_FALSO = 'mi-app@proyecto-prueba.iam.gserviceaccount.com'
export const HOJA_FALSA = '1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abc'

export interface Llaves { privada: string; publica: string }
/** Llave RSA nueva para cada prueba (nunca una real). */
export function llavesDePrueba(): Llaves {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  return { privada: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), publica: publicKey.export({ type: 'spki', format: 'pem' }).toString() }
}

const errorGoogle = (code: number, message: string, status: string) => ({ error: { code, message, status } })

/** El servidor de permisos: cambia un JWT firmado por un access_token. Lo usan Sheets y Calendar. */
export function montarTokenFalso(s: Servicios, publica: string, alcance: string) {
  const tokens = new Set<string>()
  const pub = createPublicKey(publica)
  s.extra['POST /token'] = (cuerpo: unknown) => {
    const p = new URLSearchParams(String(cuerpo ?? ''))
    if (p.get('grant_type') !== 'urn:ietf:params:oauth:grant-type:jwt-bearer') return { error: 'unsupported_grant_type', error_description: 'Invalid grant_type' }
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
    if (cab?.alg !== 'RS256' || cab?.typ !== 'JWT' || !dat) return { error: 'invalid_grant', error_description: 'Invalid JWT.' }
    if (!verify('sha256', Buffer.from(`${h}.${c}`), pub, Buffer.from(f, 'base64url'))) return { error: 'invalid_grant', error_description: 'Invalid JWT Signature.' }
    const ahora = Math.floor(Date.now() / 1000)
    if (dat.aud !== 'https://oauth2.googleapis.com/token' || typeof dat.iat !== 'number' || typeof dat.exp !== 'number' || dat.exp - dat.iat > 3600 || dat.exp < ahora || Math.abs(dat.iat - ahora) > 300) return { error: 'invalid_grant', error_description: 'Invalid JWT: Token must be a short-lived token (60 minutes) and in a reasonable timeframe.' }
    if (dat.iss !== CORREO_FALSO) return { error: 'invalid_grant', error_description: 'Invalid grant: account not found' }
    if (dat.scope !== alcance) return { error: 'invalid_scope', error_description: 'Invalid OAuth scope.' }
    const access_token = `ya29.falso-${randomBytes(12).toString('hex')}`
    tokens.add(access_token)
    return { access_token, expires_in: 3599, token_type: 'Bearer' }
  }
  /** El permiso de la última llamada, o null si no trae uno válido. */
  const autorizado = () => {
    const a = String(s.llamadas.at(-1)?.h.authorization ?? '')
    return a.startsWith('Bearer ') && tokens.has(a.slice(7))
  }
  return { tokens, autorizado }
}

/** «'Mi pestaña'!A1:C» → «Mi pestaña» */
const pestanaDe = (rango: string) => {
  const n = rango.includes('!') ? rango.slice(0, rango.lastIndexOf('!')) : rango
  return n.replace(/^'(.*)'$/, '$1')
}

export function montarFalso(s: Servicios, llaves: Llaves = llavesDePrueba()) {
  const { autorizado } = montarTokenFalso(s, llaves.publica, 'https://www.googleapis.com/auth/spreadsheets')
  /** Pestañas de la hoja compartida, con sus filas. */
  const hojas = new Map<string, string[][]>([['Pedidos', [['Fecha', 'Cliente', 'Producto', 'Cantidad']]]])
  const estado = { limite: false, sinPermiso: false, apiApagada: false }
  const prefijo = `/v4/spreadsheets/${HOJA_FALSA}/values/`
  const revisar = (ruta: string) => {
    if (!autorizado()) return errorGoogle(401, 'Request had invalid authentication credentials. Expected OAuth 2 access token, login cookie or other valid authentication credential.', 'UNAUTHENTICATED')
    if (estado.limite) return errorGoogle(429, "Quota exceeded for quota metric 'Read requests' and limit 'Read requests per minute per user'.", 'RESOURCE_EXHAUSTED')
    if (estado.apiApagada) return errorGoogle(403, 'Google Sheets API has not been used in project 123 before or it is disabled.', 'PERMISSION_DENIED')
    if (!ruta.startsWith('/v4/spreadsheets/')) return errorGoogle(404, 'Not Found', 'NOT_FOUND')
    if (!ruta.startsWith(prefijo)) return errorGoogle(404, 'Requested entity was not found.', 'NOT_FOUND')
    if (estado.sinPermiso) return errorGoogle(403, 'The caller does not have permission', 'PERMISSION_DENIED')
    return null
  }
  const rangoDe = (ruta: string) => decodeURIComponent(ruta.slice(prefijo.length).split('?')[0]!.replace(/:append$/, ''))

  s.extra['GET /v4/spreadsheets'] = (_c: unknown, ruta: string) => {
    const e = revisar(ruta)
    if (e) return e
    const rango = rangoDe(ruta)
    const filas = hojas.get(pestanaDe(rango))
    if (!filas) return errorGoogle(400, `Unable to parse range: ${rango}`, 'INVALID_ARGUMENT')
    // como Google: sin las filas vacías del final, y la respuesta trae el rango pedido
    let fin = filas.length
    while (fin > 0 && !filas[fin - 1]!.some((x) => x !== '')) fin--
    const values = filas.slice(0, fin)
    return { range: rango.includes('!') ? rango : `${rango}!A1:Z1000`, majorDimension: 'ROWS', ...(values.length ? { values } : {}) }
  }
  s.extra['POST /v4/spreadsheets'] = (c: { values?: unknown[][]; majorDimension?: string }, ruta: string) => {
    const e = revisar(ruta)
    if (e) return e
    const rango = rangoDe(ruta)
    const nombre = pestanaDe(rango)
    const filas = hojas.get(nombre)
    if (!filas) return errorGoogle(400, `Unable to parse range: ${rango}`, 'INVALID_ARGUMENT')
    const q = new URLSearchParams(ruta.split('?')[1] ?? '')
    if (!['RAW', 'USER_ENTERED'].includes(q.get('valueInputOption') ?? '')) return errorGoogle(400, "'valueInputOption' is required but not specified", 'INVALID_ARGUMENT')
    const antes = filas.length
    const nuevas = (c.values ?? []).map((f) => f.map((x) => (x == null ? '' : String(x))))
    filas.push(...nuevas)
    const ancho = Math.max(1, ...nuevas.map((f) => f.length))
    const col = String.fromCharCode(64 + Math.min(ancho, 26))
    return {
      spreadsheetId: HOJA_FALSA,
      tableRange: `${nombre}!A1:${col}${antes}`,
      updates: { spreadsheetId: HOJA_FALSA, updatedRange: `${nombre}!A${antes + 1}:${col}${antes + nuevas.length}`, updatedRows: nuevas.length, updatedColumns: ancho, updatedCells: nuevas.reduce((n, f) => n + f.length, 0) },
    }
  }
  return {
    hojas,
    estado,
    llaves,
    env: {
      GOOGLE_CUENTA_SERVICIO_CORREO: CORREO_FALSO,
      // como queda en .env: en una línea, con los saltos escritos como \n
      GOOGLE_CUENTA_SERVICIO_LLAVE: llaves.privada.replace(/\n/g, '\\n'),
      GOOGLE_SHEETS_ID: HOJA_FALSA,
      GOOGLE_API_URL: s.url,
    },
  }
}
