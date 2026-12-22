/**
 * Slack de mentira sobre el arnés: un Incoming Webhook que responde «ok» o el código de error real (invalid_token,
 * no_text…) y un secreto de firma propio para firmar peticiones como lo hace Slack (v0, HMAC-SHA256).
 */
import { createHmac } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

const RUTA = '/services/T0000FALSO/B0000FALSO'
/** Inventados para las pruebas (no son de ningún espacio de trabajo). */
export const TOKEN_FALSO = 'tokenfalsoparapruebas123'
export const SECRETO_FALSO = 'secreto-de-firma-falso'

export function montarFalso(s: Servicios) {
  const estado = { mensajes: [] as { text?: string; blocks?: unknown[] }[] }
  s.extra[`POST ${RUTA}`] = (c: { text?: string; blocks?: unknown[] } | string, ruta: string) => {
    if (ruta !== `${RUTA}/${TOKEN_FALSO}`) return 'invalid_token'
    if (typeof c !== 'object' || c === null) return 'invalid_payload'
    if (!c.text) return 'no_text'
    estado.mensajes.push(c)
    return 'ok'
  }
  return {
    env: { SLACK_WEBHOOK_URL: `${s.url}${RUTA}/${TOKEN_FALSO}`, SLACK_SIGNING_SECRET: SECRETO_FALSO },
    estado,
    /** Firma una petición como Slack: v0= + HMAC-SHA256 hex de `v0:<tiempo>:<cuerpo>`. */
    firmar(cuerpo: string, tiempo = String(Math.floor(Date.now() / 1000)), secreto = SECRETO_FALSO) {
      return { 'x-slack-request-timestamp': tiempo, 'x-slack-signature': `v0=${createHmac('sha256', secreto).update(`v0:${tiempo}:${cuerpo}`).digest('hex')}` }
    },
  }
}
