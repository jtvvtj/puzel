/**
 * Send API de Messenger de mentira sobre el arnés: responde como POST /<versión>/<página>/messages (forma copiada de la
 * documentación oficial: { recipient_id, message_id }). Las personas que no escribieron en las últimas 24 horas solo
 * aceptan la etiqueta HUMAN_AGENT. Los errores con el cuerpo real de Meta. `aviso()` arma un aviso firmado.
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'token-pagina-falso-para-pruebas'
export const PAGINA_ID = '104000000000001'
export const SECRETO_FALSO = 'secreto-de-app-falso'
export const VERIFICACION_FALSA = 'verificacion-falsa'
export const PSID = '2500000000000001'
const VERSION = 'v27.0'

export function montarFalso(s: Servicios) {
  const estado = {
    /** Personas que no escriben hace más de 24 horas. */
    fueraDeVentana: new Set<string>(),
    limite: false,
    enviados: [] as { recipient: { id: string }; messaging_type: string; tag?: string; message: { text: string } }[],
  }
  const error = (code: number, message: string, type = 'OAuthException', error_subcode?: number) => ({ error: { message, type, code, ...(error_subcode ? { error_subcode } : {}), fbtrace_id: 'Aprueba' } })
  s.extra[`POST /${VERSION}`] = (c: (typeof estado.enviados)[number], ruta: string) => {
    if (ruta !== `/${VERSION}/${PAGINA_ID}/messages`) return error(100, 'Unsupported post request.', 'GraphMethodException')
    if (s.llamadas.at(-1)?.h.authorization !== `Bearer ${TOKEN_FALSO}`) return error(190, 'Invalid OAuth access token - Cannot parse access token')
    if (estado.limite) return error(613, 'Calls to this api have exceeded the rate limit.')
    if (!['RESPONSE', 'UPDATE', 'MESSAGE_TAG'].includes(c.messaging_type) || !c.recipient?.id || !c.message?.text) return error(100, 'Invalid parameter')
    if (c.recipient.id !== PSID) return error(100, 'No matching user found')
    if (estado.fueraDeVentana.has(c.recipient.id) && !(c.messaging_type === 'MESSAGE_TAG' && c.tag === 'HUMAN_AGENT')) return error(10, 'This message is sent outside of allowed window.', 'OAuthException', 2018278)
    estado.enviados.push(c)
    return { recipient_id: c.recipient.id, message_id: `m_${randomBytes(18).toString('base64url')}` }
  }
  const aviso = (o: { texto?: string; id?: string; eco?: boolean; secreto?: string; hora?: number } = {}) => {
    const crudo = JSON.stringify({
      object: 'page',
      entry: [{ id: PAGINA_ID, time: 1458692752478, messaging: [{ sender: { id: o.eco ? PAGINA_ID : PSID }, recipient: { id: o.eco ? PSID : PAGINA_ID }, timestamp: o.hora ?? 1458692752478, message: { mid: o.id ?? `m_${randomBytes(9).toString('base64url')}`, text: o.texto ?? 'hello, world!', ...(o.eco ? { is_echo: true } : {}) } }] }],
    })
    return { crudo, firma: `sha256=${createHmac('sha256', o.secreto ?? SECRETO_FALSO).update(crudo).digest('hex')}` }
  }
  return {
    env: { MESSENGER_TOKEN_PAGINA: TOKEN_FALSO, MESSENGER_PAGINA_ID: PAGINA_ID, MESSENGER_SECRETO_APP: SECRETO_FALSO, MESSENGER_TOKEN_VERIFICACION: VERIFICACION_FALSA, MESSENGER_URL: s.url },
    estado,
    aviso,
  }
}
