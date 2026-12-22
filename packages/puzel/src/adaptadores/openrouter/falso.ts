/**
 * OpenRouter de mentira sobre el arnés: lista de modelos (unos gratis, otros no) y respuestas con el formato OpenAI de
 * chat. `limite = true` imita el tope gratis (la respuesta trae el error de límite). Para una IA de mentira más completa
 * (varios formatos, guiones), ver IaFalsa en perfiles/falsos/ia.ts.
 */
import type { Servicios } from '../../comprobar/arnes'

export const CLAVE_FALSA = 'sk-or-falsa-para-pruebas'
export const MODELOS = ['meta-llama/modelo-de-prueba:free', 'mistralai/otro-de-prueba:free', 'openai/modelo-que-cobra']

export function montarFalso(s: Servicios) {
  const estado = { limite: false, preguntas: [] as { model: string; messages: { role: string; content: string }[] }[] }
  const autorizado = () => s.llamadas.at(-1)?.h.authorization === `Bearer ${CLAVE_FALSA}`
  s.extra['GET /api/v1/models'] = () => (autorizado() ? { data: MODELOS.map((id) => ({ id, name: id })) } : { error: { code: 401, message: 'No auth credentials found' } })
  s.extra['POST /api/v1/chat/completions'] = (c: { model: string; messages: { role: string; content: string }[] }) => {
    if (!autorizado()) return { error: { code: 401, message: 'No auth credentials found' } }
    if (estado.limite) return { error: { code: 429, message: 'Rate limit exceeded: free-models-per-day' } }
    estado.preguntas.push(c)
    const ultima = c.messages.at(-1)?.content ?? ''
    return { id: 'gen-prueba', model: c.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: `Respuesta de prueba a: ${ultima.slice(0, 60)}` } }] }
  }
  return { env: { OPENROUTER_API_KEY: CLAVE_FALSA, OPENROUTER_URL: s.url }, estado }
}
