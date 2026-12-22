/**
 * Mistral de mentira sobre el arnés: lista de modelos y chat con formato OpenAI bajo /v1.
 * `sinPago = true` imita una cuenta en modo gratis (sin API: 402, código 2314); `limite = true`, el tope (429).
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'mistral-falsa-para-pruebas'
export const MODELOS = ['mistral-large-latest', 'mistral-de-prueba']

export function montarFalso(s: Servicios) {
  const estado = { limite: false, sinPago: false, preguntas: [] as { model: string; messages: { role: string; content: string }[]; max_tokens?: number }[] }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`
  const sinClave = { object: 'error', message: 'Unauthorized', type: 'unauthorized', code: '401' }
  s.extra['GET /v1/models'] = () => (autorizado() ? { object: 'list', data: MODELOS.map((id) => ({ id, object: 'model', owned_by: 'mistralai' })) } : sinClave)
  s.extra['POST /v1/chat/completions'] = (c: (typeof estado.preguntas)[number]) => {
    if (!autorizado()) return sinClave
    if (estado.sinPago) return { object: 'error', message: 'No payment method or plan for API usage', type: 'payment_required', code: '2314' }
    if (estado.limite) return { object: 'error', message: 'Requests rate limit exceeded', type: 'rate_limited', code: '429' }
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'cmpl-prueba', object: 'chat.completion', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { MISTRAL_API_KEY: CLAVE_FALSA, MISTRAL_URL: s.url }, estado }
}
