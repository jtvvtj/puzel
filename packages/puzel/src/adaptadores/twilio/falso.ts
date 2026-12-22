/**
 * Twilio de mentira sobre el arnés: crear mensaje (formulario To/From/Body con autenticación Basic) y consultarlo, con la
 * forma de las respuestas reales y sus errores ({ code, message, more_info, status }). Imita los números «mágicos» de las
 * credenciales de prueba (From +15005550006 válido, +15005550001 inválido; To +15005550001 inválido, +15005550002 sin
 * ruta). Las cuentas y claves son inventadas.
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'

export const SID_FALSO = `AC${'fa15e'.padEnd(32, '0')}`
export const TOKEN_FALSO = 'token-falso-para-pruebas'

const error = (status: number, code: number, message: string) => ({ code, message, more_info: `https://www.twilio.com/docs/errors/${code}`, status })

export function montarFalso(s: Servicios) {
  const estado = { limite: false, mensajes: new Map<string, { sid: string; to: string; from: string; body: string; status: string; status_callback?: string }>() }
  const raiz = `/2010-04-01/Accounts/${SID_FALSO}/Messages`
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Basic ${Buffer.from(`${SID_FALSO}:${TOKEN_FALSO}`).toString('base64')}`
  s.extra[`POST ${raiz}.json`] = (c: unknown) => {
    if (!autorizado()) return error(401, 20003, 'Authenticate')
    if (estado.limite) return { message: 'Too Many Requests', status: 429 }
    const p = new URLSearchParams(typeof c === 'string' ? c : '')
    const to = p.get('To') ?? ''
    const from = p.get('From') ?? ''
    const body = p.get('Body') ?? ''
    if (!to) return error(400, 21201, 'No \'To\' number is specified')
    if (from.endsWith('+15005550001')) return error(400, 21212, `The 'From' number ${from} is not a valid phone number, shortcode, or alphanumeric sender ID.`)
    if (to.endsWith('+15005550001')) return error(400, 21211, `The 'To' number ${to} is not a valid phone number.`)
    if (to.endsWith('+15005550002')) return error(400, 21612, 'The \'To\' phone number is not currently reachable via SMS.')
    if (!body) return error(400, 21602, 'Message body is required.')
    const sid = `SM${randomBytes(16).toString('hex')}`
    const m = { sid, to, from, body, status: 'queued', ...(p.get('StatusCallback') ? { status_callback: p.get('StatusCallback')! } : {}) }
    estado.mensajes.set(sid, m)
    return { account_sid: SID_FALSO, api_version: '2010-04-01', body, date_created: new Date().toUTCString(), direction: 'outbound-api', error_code: null, error_message: null, from, num_segments: '1', sid, status: 'queued', to, uri: `${raiz}/${sid}.json` }
  }
  s.extra[`GET ${raiz}`] = (_c: unknown, ruta: string) => {
    if (!autorizado()) return error(401, 20003, 'Authenticate')
    const m = estado.mensajes.get(ruta.slice(raiz.length + 1).replace(/\.json$/, ''))
    if (!m) return error(404, 20404, 'The requested resource was not found')
    return { account_sid: SID_FALSO, body: m.body, error_code: m.status === 'failed' ? 30003 : null, error_message: m.status === 'failed' ? 'Unreachable destination handset' : null, from: m.from, num_segments: '1', sid: m.sid, status: m.status, to: m.to }
  }
  return { env: { TWILIO_ACCOUNT_SID: SID_FALSO, TWILIO_AUTH_TOKEN: TOKEN_FALSO, TWILIO_FROM: '+15005550006', TWILIO_WHATSAPP_FROM: '+14155238886', TWILIO_URL: s.url }, estado }
}
