/**
 * IA con Cerebras (https://inference-docs.cerebras.ai/api-reference/chat-completions): modelos abiertos muy rápidos,
 * con formato OpenAI. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la clave nunca debe
 * llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/cerebras.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Ojo con lo gratis (revisado 2026-12-21, https://inference-docs.cerebras.ai/support/rate-limits): NO hay un plan
 * gratis que se renueve. Las cuentas nuevas reciben 5 dólares de crédito al agregar un medio de pago verificado, y
 * vencen a los 30 días. Límites de la prueba por modelo: qwen-3.8-27b, 300 preguntas por minuto; gpt-oss-120b, 5 por
 * minuto y 1 millón de tokens al día; inkling-2-small, 15 por minuto y 1 millón de tokens al día. Al pasarse responde
 * 429. Cerebras reserva de antemano los tokens de la respuesta (unos 16.000 si no se dice cuántos), así que un 429
 * puede llegar antes de tiempo: por eso aquí se piden 1.024 por defecto.
 * Datos: Cerebras dice que no guarda lo que mandas ni lo que responde (https://www.cerebras.ai/privacy-policy, punto 6);
 * si entrena con ello no lo dice (pendiente). No mandes datos personales de tus clientes. Usa una sola cuenta: no
 * abras otras para juntar créditos o límites.
 *
 * Claves en .env: CEREBRAS_API_KEY (obligatoria). CEREBRAS_MODELO (opcional; si no, qwen-3.8-27b).
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

export const MODELO_POR_DEFECTO = 'qwen-3.8-27b'
const TOKENS_POR_DEFECTO = 1024

function base(env: Env) {
  const u = env.CEREBRAS_URL?.trim()
  return `${u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.cerebras.ai'}/v1`
}
const LIMITE = 'Cerebras: llegaste al límite de tu cuenta (preguntas por minuto o tokens del día, según el modelo). Espera un minuto y vuelve a intentar; si fue el tope del día, mañana. Pedir respuestas más cortas también ayuda. No abras otra cuenta para saltártelo.'

async function pedir<T>(env: Env, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = env.CEREBRAS_API_KEY?.trim()
  if (!clave) throw new Error('Cerebras: falta CEREBRAS_API_KEY en .env (se crea en cloud.cerebras.ai, en API Keys).')
  const r = await fetch(`${base(env)}${ruta}`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(60_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { type?: string; code?: string | number; status_code?: number; message?: string; error?: { code?: string | number; message?: string } }) | null
  const codigo = String(j?.code ?? j?.error?.code ?? '')
  const mensaje = j?.message ?? j?.error?.message
  if (r.status === 429 || j?.status_code === 429 || codigo === '429' || /quota_exceeded|rate_limit|too_many/.test(codigo)) throw new Error(LIMITE)
  if (r.status === 402) throw new Error('Cerebras: se acabó tu crédito (o venció a los 30 días). Revisa tu cuenta en cloud.cerebras.ai.')
  if (r.status === 401 || codigo === '401' || codigo === 'wrong_api_key') throw new Error('Cerebras no reconoce la clave: revisa CEREBRAS_API_KEY en .env.')
  if (!r.ok || !j || j.error || (codigo && !('choices' in j) && !('data' in j))) throw new Error(`Cerebras respondió con un problema (${r.status}): ${String(mensaje ?? 'respuesta inesperada').slice(0, 200)}`)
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
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('Cerebras: la pregunta está vacía.')
  const modelo = o.modelo?.trim() || env.CEREBRAS_MODELO?.trim() || MODELO_POR_DEFECTO
  if (!/^[\w.:/-]{1,100}$/.test(modelo)) throw new Error('Cerebras: el nombre del modelo no es válido (revisa CEREBRAS_MODELO).')
  const tokens = Math.min(Math.max(1, Math.floor(o.maxTokens ?? TOKENS_POR_DEFECTO)), 32_000)
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, max_completion_tokens: tokens })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('Cerebras: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
