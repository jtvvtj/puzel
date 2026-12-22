/**
 * Cloudflare Workers AI de mentira sobre el arnés: la entrada compatible con OpenAI
 * (/client/v4/accounts/<cuenta>/ai/v1/chat/completions). `sinNeuronas = true` imita el fin de las 10.000 neuronas del
 * día (código 3036) y `lleno = true` el «sin capacidad» (código 3040), con la forma de error de la API de Cloudflare.
 */
import type { Servicios } from '../../comprobar/arnes'

export const CUENTA_FALSA = '0123456789abcdef0123456789abcdef'
export const TOKEN_FALSO = 'cf-token-falso-para-pruebas'

export function montarFalso(s: Servicios) {
  const estado = { sinNeuronas: false, lleno: false, preguntas: [] as { model: string; messages: { role: string; content: string }[] }[] }
  const error = (code: number, message: string) => ({ success: false, errors: [{ code, message }], messages: [], result: null })
  s.extra['POST /client/v4/accounts'] = (c: (typeof estado.preguntas)[number], ruta: string) => {
    if (s.llamadas.at(-1)?.h.authorization !== `Bearer ${TOKEN_FALSO}`) return error(10000, 'Authentication error')
    if (ruta !== `/client/v4/accounts/${CUENTA_FALSA}/ai/v1/chat/completions`) return error(7003, 'Could not route to the requested URL')
    if (estado.sinNeuronas) return error(3036, 'Account limited: you have used up your daily free allocation of 10,000 neurons')
    if (estado.lleno) return error(3040, 'Out of capacity')
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'id-prueba', object: 'chat.completion', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { CLOUDFLARE_ACCOUNT_ID: CUENTA_FALSA, CLOUDFLARE_API_TOKEN: TOKEN_FALSO, CLOUDFLARE_URL: s.url }, estado }
}
