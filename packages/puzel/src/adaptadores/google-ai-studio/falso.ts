/**
 * Gemini de mentira sobre el arnés: la entrada compatible con OpenAI (/v1beta/openai). `limite = true` imita el tope
 * gratis con el error de Google (RESOURCE_EXHAUSTED, que a veces viene dentro de una lista).
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'gemini-falsa-para-pruebas'
export const MODELOS = ['models/gemini-helium', 'models/gemini-3.5-flash-lite']

export function montarFalso(s: Servicios) {
  const estado = { limite: false, preguntas: [] as { model: string; messages: { role: string; content: string }[] }[] }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`
  const sinClave = [{ error: { code: 400, message: 'API key not valid. Please pass a valid API key.', status: 'INVALID_ARGUMENT' } }]
  s.extra['GET /v1beta/openai/models'] = () => (autorizado() ? { object: 'list', data: MODELOS.map((id) => ({ id, object: 'model', owned_by: 'google' })) } : sinClave)
  s.extra['POST /v1beta/openai/chat/completions'] = (c: (typeof estado.preguntas)[number]) => {
    if (!autorizado()) return sinClave
    if (estado.limite) return [{ error: { code: 429, message: 'You exceeded your current quota, please check your plan and billing details.', status: 'RESOURCE_EXHAUSTED' } }]
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'prueba', object: 'chat.completion', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { GEMINI_API_KEY: CLAVE_FALSA, GEMINI_URL: s.url }, estado }
}
