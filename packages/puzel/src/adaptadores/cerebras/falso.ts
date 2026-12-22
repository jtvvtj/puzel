/**
 * Cerebras de mentira sobre el arnés: lista de modelos (formato de /v1/models de su documentación) y chat con formato
 * OpenAI. `limite = true` imita el 429 por tokens.
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'csk-falsa-para-pruebas'
export const MODELOS = ['qwen-3.8-27b', 'gpt-oss-120b', 'inkling-2-small']

export function montarFalso(s: Servicios) {
  const estado = { limite: false, preguntas: [] as { model: string; messages: { role: string; content: string }[]; max_completion_tokens?: number }[] }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`
  const sinClave = { message: 'Wrong API Key', type: 'invalid_request_error', param: 'api_key', code: 'wrong_api_key' }
  s.extra['GET /v1/models'] = () => (autorizado() ? { object: 'list', data: MODELOS.map((id) => ({ id, object: 'model', created: 0, owned_by: 'Cerebras' })) } : sinClave)
  s.extra['POST /v1/chat/completions'] = (c: (typeof estado.preguntas)[number]) => {
    if (!autorizado()) return sinClave
    if (estado.limite) return { message: 'Tokens per minute limit exceeded - too many tokens processed.', type: 'too_many_tokens_error', param: 'quota', code: 'token_quota_exceeded', status_code: 429 }
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'chatcmpl-prueba', object: 'chat.completion', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { CEREBRAS_API_KEY: CLAVE_FALSA, CEREBRAS_URL: s.url }, estado }
}
