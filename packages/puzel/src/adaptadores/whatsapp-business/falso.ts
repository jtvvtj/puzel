/**
 * WhatsApp Cloud API de mentira sobre el arnés: responde como POST /<versión>/<número>/messages (forma copiada de la
 * documentación oficial) y, como el número de prueba de Meta, solo deja escribir a los destinatarios de la lista. Los
 * errores salen con el cuerpo real de Meta ({ error: { message, type, code, … } }). `aviso()` arma un aviso del webhook
 * firmado como lo firma Meta (X-Hub-Signature-256).
 */
import { createHmac, randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const TOKEN_FALSO = 'token-falso-para-pruebas'
export const NUMERO_ID = '106540352242922'
export const SECRETO_FALSO = 'secreto-de-app-falso'
export const VERIFICACION_FALSA = 'verificacion-falsa'
/** La versión que usa el módulo por defecto (el arnés calza por el primer tramo de la ruta). */
const VERSION = 'v27.0'

export function montarFalso(s: Servicios) {
  const estado = {
    /** Destinatarios permitidos (como la lista del número de prueba). */
    destinatarios: new Set(['56912345678']),
    /** Números que no te escriben hace más de 24 horas (solo aceptan plantillas). */
    fueraDeVentana: new Set<string>(),
    plantillas: new Set(['hello_world', 'pedido_listo']),
    limite: false,
    enviados: [] as { to: string; type: string; text?: { body: string }; template?: { name: string; language: { code: string }; components?: unknown[] } }[],
  }
  const error = (code: number, message: string, type = 'OAuthException') => ({ error: { message: `(#${code}) ${message}`, type, code, error_data: { messaging_product: 'whatsapp', details: message }, fbtrace_id: 'Aprueba' } })
  s.extra[`POST /${VERSION}`] = (c: (typeof estado.enviados)[number] & { messaging_product?: string }, ruta: string) => {
    if (!new RegExp(`^/v\\d+\\.\\d/${NUMERO_ID}/messages$`).test(ruta)) return error(100, 'Unsupported post request.', 'GraphMethodException')
    if (s.llamadas.at(-1)?.h.authorization !== `Bearer ${TOKEN_FALSO}`) return error(190, 'Invalid OAuth access token - Cannot parse access token')
    if (estado.limite) return error(130429, 'Rate limit hit')
    if (c.messaging_product !== 'whatsapp') return error(100, 'Invalid parameter')
    const to = String(c.to ?? '').replace(/^\+/, '')
    if (!estado.destinatarios.has(to)) return error(131030, 'Recipient phone number not in allowed list')
    if (c.type === 'text' && estado.fueraDeVentana.has(to)) return error(131047, 'Re-engagement message')
    if (c.type === 'template' && !estado.plantillas.has(String(c.template?.name))) return error(132001, 'Template name does not exist in the translation')
    estado.enviados.push(c)
    return { messaging_product: 'whatsapp', contacts: [{ input: c.to, wa_id: to }], messages: [{ id: `wamid.${randomBytes(18).toString('base64url')}` }] }
  }
  /** Un aviso del webhook con un mensaje de texto, firmado con el secreto de la app (o con otro, para probar). */
  const aviso = (texto: string, o: { de?: string; id?: string; secreto?: string } = {}) => {
    const crudo = JSON.stringify({
      object: 'whatsapp_business_account',
      entry: [{ id: '102290129340398', changes: [{ field: 'messages', value: {
        messaging_product: 'whatsapp',
        metadata: { display_phone_number: '15550783881', phone_number_id: NUMERO_ID },
        contacts: [{ profile: { name: 'Ana Pérez' }, wa_id: o.de ?? '56912345678' }],
        messages: [{ from: o.de ?? '56912345678', id: o.id ?? `wamid.${randomBytes(18).toString('base64url')}`, timestamp: '1766300000', type: 'text', text: { body: texto } }],
      } }] }],
    })
    return { crudo, firma: `sha256=${createHmac('sha256', o.secreto ?? SECRETO_FALSO).update(crudo).digest('hex')}` }
  }
  return {
    env: { WHATSAPP_TOKEN: TOKEN_FALSO, WHATSAPP_NUMERO_ID: NUMERO_ID, WHATSAPP_SECRETO_APP: SECRETO_FALSO, WHATSAPP_TOKEN_VERIFICACION: VERIFICACION_FALSA, WHATSAPP_URL: s.url },
    estado,
    aviso,
  }
}
