/**
 * IA con Groq (https://console.groq.com/docs/openai): modelos abiertos muy rápidos, con formato OpenAI. Lo agregó Puzel
 * desde la Tienda de conexiones. Va en el servidor de tu app: la clave nunca debe llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/groq.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Plan gratis (revisado 2026-12-21, https://console.groq.com/docs/rate-limits, pestaña «Free Plan Limits»): por modelo,
 * p. ej. openai/gpt-oss-20b, openai/gpt-oss-120b y qwen/qwen3.8-27b: 10 pedidos por minuto, 100 al día, 8.000 tokens
 * por minuto y 200.000 al día. Los límites son de tu organización (todas tus claves suman juntas). Al pasarse responde
 * 429 con «retry-after» (segundos que hay que esperar).
 * Importante: una cuenta por persona. La política de uso de Groq (https://console.groq.com/docs/legal/ai-policy)
 * prohíbe registrar varias cuentas para pasarse de los límites. Datos: Groq no guarda lo que mandas, salvo hasta 30 días
 * para revisar fallas o abusos (https://console.groq.com/docs/your-data); si entrena con ello no lo dice (pendiente).
 * No mandes datos personales de tus clientes.
 *
 * Claves en .env: GROQ_API_KEY (obligatoria). GROQ_MODELO (opcional; si no, openai/gpt-oss-20b).
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

export const MODELO_POR_DEFECTO = 'openai/gpt-oss-20b'

function base(env: Env) {
  const u = env.GROQ_URL?.trim()
  return `${u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.groq.com'}/openai/v1`
}
function limite(espera: string | null) {
  const s = Number(espera)
  const cuando = Number.isFinite(s) && s > 0 ? `Espera unos ${Math.ceil(s)} segundos y vuelve a intentar.` : 'Espera un minuto y vuelve a intentar; si fue el tope del día, mañana.'
  return `Groq: llegaste al límite gratis (10 preguntas por minuto y 100 al día por modelo). ${cuando} No abras otra cuenta: está prohibido.`
}

async function pedir<T>(env: Env, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = env.GROQ_API_KEY?.trim()
  if (!clave) throw new Error('Groq: falta GROQ_API_KEY en .env (se crea en console.groq.com, en API Keys).')
  const r = await fetch(`${base(env)}${ruta}`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(60_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: { code?: string | number; message?: string } }) | null
  const codigo = j?.error?.code
  if (r.status === 429 || codigo === 'rate_limit_exceeded' || codigo === 429) throw new Error(limite(r.headers.get('retry-after')))
  if (r.status === 401 || codigo === 'invalid_api_key') throw new Error('Groq no reconoce la clave: revisa GROQ_API_KEY en .env.')
  if (!r.ok || !j || j.error) throw new Error(`Groq respondió con un problema (${r.status}): ${String(j?.error?.message ?? 'respuesta inesperada').slice(0, 200)}`)
  return j
}

/** Los modelos que tu cuenta puede usar. */
export async function modelos(env: Env = process.env): Promise<string[]> {
  const j = await pedir<{ data?: { id: string }[] }>(env, '/models')
  return (j.data ?? []).map((m) => m.id)
}

/** Le pregunta a la IA. `pregunta`: un texto o la conversación completa. */
export async function preguntarIA(pregunta: string | Mensaje[], o: { modelo?: string; maxTokens?: number } = {}, env: Env = process.env): Promise<{ texto: string; modelo: string }> {
  const mensajes: Mensaje[] = typeof pregunta === 'string' ? [{ role: 'user', content: pregunta }] : pregunta
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('Groq: la pregunta está vacía.')
  const modelo = o.modelo?.trim() || env.GROQ_MODELO?.trim() || MODELO_POR_DEFECTO
  if (!/^[\w.:/-]{1,100}$/.test(modelo)) throw new Error('Groq: el nombre del modelo no es válido (revisa GROQ_MODELO).')
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, ...(o.maxTokens ? { max_completion_tokens: Math.min(Math.max(1, Math.floor(o.maxTokens)), 32_000) } : {}) })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('Groq: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
