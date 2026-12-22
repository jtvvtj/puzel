/**
 * Groq de mentira sobre el arnés: lista de modelos y respuestas con el formato OpenAI de chat bajo /openai/v1.
 * `limite = true` imita el tope gratis (el cuerpo de error que manda Groq con el 429).
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'gsk_falsa_para_pruebas'
export const MODELOS = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b']

export function montarFalso(s: Servicios) {
  const estado = { limite: false, preguntas: [] as { model: string; messages: { role: string; content: string }[]; max_completion_tokens?: number }[] }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`
  const sinClave = { error: { message: 'Invalid API Key', type: 'invalid_request_error', code: 'invalid_api_key' } }
  s.extra['GET /openai/v1/models'] = () => (autorizado() ? { object: 'list', data: MODELOS.map((id) => ({ id, object: 'model', owned_by: 'prueba' })) } : sinClave)
  s.extra['POST /openai/v1/chat/completions'] = (c: (typeof estado.preguntas)[number]) => {
    if (!autorizado()) return sinClave
    if (estado.limite) return { error: { message: `Rate limit reached for model \`${c.model}\` on requests per day (RPD): Limit 100`, type: 'requests', code: 'rate_limit_exceeded' } }
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'chatcmpl-prueba', object: 'chat.completion', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { GROQ_API_KEY: CLAVE_FALSA, GROQ_URL: s.url }, estado }
}
