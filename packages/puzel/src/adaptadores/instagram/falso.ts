/**
 * API de Instagram (Instagram Login) de mentira sobre el arnés: contenedores (POST /<versión>/<cuenta>/media), estado
 * (GET /<versión>/<contenedor>?fields=status_code), publicar (media_publish), mensajes (POST …/messages) y renovar el
 * token (GET /refresh_access_token). Formas copiadas de la documentación oficial; los errores con el cuerpo real de Meta
 * ({ error: { message, type, code, … } }). `aviso()` arma un aviso del webhook firmado como lo firma Meta.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'token-instagram-falso-para-pruebas'
export const CUENTA_ID = '17841400000000001'
export const SECRETO_FALSO = 'secreto-instagram-falso'
export const VERIFICACION_FALSA = 'verificacion-falsa'
const VERSION = 'v27.0'

interface Contenedor { id: string; tipo: 'foto' | 'carrusel'; image_url?: string; caption?: string; hijos?: string[]; carrusel?: boolean; consultas: number; publicado?: string }

export function montarFalso(s: Servicios) {
  const estado = {
    contenedores: new Map<string, Contenedor>(),
    publicadas: [] as Contenedor[],
    mensajes: [] as { recipient: { id: string }; message: { text: string } }[],
    /** Cuántas consultas de estado responde IN_PROGRESS antes de FINISHED. */
    demora: 0,
    /** Contenedores que fallan al prepararse (status_code ERROR). */
    fallaPreparar: false,
    limite: false,
    sinPermiso: false,
  }
  const error = (code: number, message: string, type = 'OAuthException') => ({ error: { message, type, code, fbtrace_id: 'Aprueba' } })
  const auth = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${TOKEN_FALSO}`
  const nuevoId = () => `1790${Math.floor(Math.random() * 1e12)}`

  s.extra[`POST /${VERSION}`] = (c: Record<string, unknown>, ruta: string) => {
    if (!auth()) return error(190, 'Invalid OAuth access token - Cannot parse access token')
    if (estado.limite) return error(4, 'Application request limit reached')
    const m = new RegExp(`^/v\\d+\\.\\d/(\\d+)/(media|media_publish|messages)$`).exec(ruta)
    if (!m || m[1] !== CUENTA_ID) return error(100, 'Unsupported post request.', 'GraphMethodException')
    if (estado.sinPermiso) return error(10, 'Application does not have permission for this action')
    if (m[2] === 'media') {
      if (c.media_type === 'CAROUSEL') {
        const hijos = String(c.children ?? '').split(',').filter(Boolean)
        if (hijos.length < 2 || hijos.length > 20 || hijos.some((h) => !estado.contenedores.get(h)?.carrusel)) return error(100, 'Invalid parameter')
        const k: Contenedor = { id: nuevoId(), tipo: 'carrusel', hijos, caption: c.caption as string | undefined, consultas: 0 }
        estado.contenedores.set(k.id, k)
        return { id: k.id }
      }
      if (typeof c.image_url !== 'string' || !c.image_url.startsWith('https://')) return error(100, 'Invalid parameter')
      const k: Contenedor = { id: nuevoId(), tipo: 'foto', image_url: c.image_url, caption: c.caption as string | undefined, carrusel: c.is_carousel_item === true, consultas: 0 }
      estado.contenedores.set(k.id, k)
      return { id: k.id }
    }
    if (m[2] === 'media_publish') {
      const k = estado.contenedores.get(String(c.creation_id))
      if (!k) return error(100, 'Invalid parameter')
      if (k.consultas <= estado.demora) return error(9007, 'The media is not ready for publishing, please wait for a moment')
      k.publicado = `1791${Math.floor(Math.random() * 1e12)}`
      estado.publicadas.push(k)
      return { id: k.publicado }
    }
    // messages
    const b = c as { recipient?: { id?: string }; message?: { text?: string } }
    if (!b.recipient?.id || !b.message?.text) return error(100, 'Invalid parameter')
    estado.mensajes.push(b as (typeof estado.mensajes)[number])
    return { recipient_id: b.recipient.id, message_id: `aWdfZAG1faXRlbToxOk${randomBytes(9).toString('base64url')}` }
  }
  s.extra[`GET /${VERSION}`] = (_c: unknown, ruta: string) => {
    if (!auth()) return error(190, 'Invalid OAuth access token - Cannot parse access token')
    const m = /^\/v\d+\.\d\/(\d+)\?fields=status_code$/.exec(ruta)
    const k = m ? estado.contenedores.get(m[1]!) : undefined
    if (!k) return error(100, 'Unsupported get request.', 'GraphMethodException')
    k.consultas++
    if (estado.fallaPreparar) return { status_code: 'ERROR', id: k.id }
    return { status_code: k.publicado ? 'PUBLISHED' : k.consultas > estado.demora ? 'FINISHED' : 'IN_PROGRESS', id: k.id }
  }
  s.extra['GET /refresh_access_token'] = (_c: unknown, ruta: string) => {
    const q = new URLSearchParams(ruta.split('?')[1] ?? '')
    if (q.get('grant_type') !== 'ig_refresh_token') return error(100, 'Invalid parameter')
    if (q.get('access_token') !== TOKEN_FALSO) return error(190, 'Error validating access token')
    return { access_token: `${TOKEN_FALSO}-renovado`, token_type: 'bearer', expires_in: 5183944 }
  }

  /** Un aviso del webhook (mensaje directo o comentario), firmado con el secreto de la app (o con otro). */
  const aviso = (o: { texto?: string; de?: string; id?: string; eco?: boolean; comentario?: string; secreto?: string } = {}) => {
    const entrada: Record<string, unknown> = { id: CUENTA_ID, time: 1766300000 }
    if (o.comentario !== undefined) Object.assign(entrada, { field: 'comments', value: { id: '17865799348089039', from: { id: '1234567890', username: 'ana.perez' }, text: o.comentario, media: { id: '17887498072083520', media_product_type: 'FEED' } } })
    else entrada.messaging = [{ sender: { id: o.eco ? CUENTA_ID : o.de ?? '6789012345678901' }, recipient: { id: o.eco ? '6789012345678901' : CUENTA_ID }, timestamp: 1766300000123, message: { mid: o.id ?? `aWdf${randomBytes(9).toString('base64url')}`, text: o.texto ?? 'Hola', ...(o.eco ? { is_echo: true } : {}) } }]
    const crudo = JSON.stringify({ object: 'instagram', entry: [entrada] })
    return { crudo, firma: `sha256=${createHmac('sha256', o.secreto ?? SECRETO_FALSO).update(crudo).digest('hex')}` }
  }
  return {
    env: { INSTAGRAM_TOKEN: TOKEN_FALSO, INSTAGRAM_CUENTA_ID: CUENTA_ID, INSTAGRAM_SECRETO_APP: SECRETO_FALSO, INSTAGRAM_TOKEN_VERIFICACION: VERIFICACION_FALSA, INSTAGRAM_URL: s.url },
    estado,
    aviso,
  }
}
