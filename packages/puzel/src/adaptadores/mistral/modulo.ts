/**
 * IA con Mistral (https://docs.mistral.ai/api/endpoint/chat): modelos europeos, con formato OpenAI. Lo agregó Puzel desde
 * la Tienda de conexiones. Va en el servidor de tu app: la clave nunca debe llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/mistral.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Ojo con lo gratis (revisado 2026-12-21, https://docs.mistral.ai/deployment/ai-studio/tier): el modo gratis («Free
 * mode») trae un poco de uso para probar Vibe y Studio, pero NO la API. Puedes crear la clave, pero cada pregunta
 * responde 402 (código 2314) hasta que actives el pago por uso con crédito prepagado o el plan Pro o Team.
 * Los límites (pedidos por segundo y tokens por minuto) se ven en tu panel de Mistral, en «Rate limits»; al pasarse
 * responde 429.
 * Datos: Mistral puede usar lo que mandas por la API para mejorar sus servicios; se apaga en el panel, Privacy,
 * «Anonymous improvement data» (https://help.mistral.ai/en/articles/455207-can-i-try-the-api-for-free). No mandes
 * datos personales de tus clientes. Usa una sola cuenta: no abras otras para juntar límites.
 *
 * Claves en .env: MISTRAL_API_KEY (obligatoria). MISTRAL_MODELO (opcional; si no, mistral-large-latest, el del ejemplo
 * de su documentación).
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

export const MODELO_POR_DEFECTO = 'mistral-large-latest'

function base(env: Env) {
  const u = env.MISTRAL_URL?.trim()
  return `${u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.mistral.ai'}/v1`
}
function limite(espera: string | null) {
  const s = Number(espera)
  const cuando = Number.isFinite(s) && s > 0 ? `Espera unos ${Math.ceil(s)} segundos y vuelve a intentar.` : 'Espera un poco y vuelve a intentar.'
  return `Mistral: llegaste al límite de preguntas de tu cuenta (lo ves en tu panel, en «Rate limits»). ${cuando} No abras otra cuenta para saltártelo.`
}
const SIN_API_GRATIS = 'Mistral: tu cuenta no tiene uso de la API (el modo gratis no la incluye). Activa el pago por uso con crédito prepagado o el plan Pro en console.mistral.ai, o usa otra IA con capa gratis.'

async function pedir<T>(env: Env, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = env.MISTRAL_API_KEY?.trim()
  if (!clave) throw new Error('Mistral: falta MISTRAL_API_KEY en .env (se crea en console.mistral.ai, en API Keys).')
  const r = await fetch(`${base(env)}${ruta}`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json', accept: 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(60_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { object?: string; code?: string | number; message?: string; detail?: unknown }) | null
  const error = j?.object === 'error'
  const codigo = String(j?.code ?? '')
  if (r.status === 429 || (error && codigo === '429')) throw new Error(limite(r.headers.get('retry-after')))
  if (r.status === 402 || codigo === '2314') throw new Error(SIN_API_GRATIS)
  if (r.status === 401 || (error && codigo === '401')) throw new Error('Mistral no reconoce la clave: revisa MISTRAL_API_KEY en .env.')
  if (!r.ok || !j || error) throw new Error(`Mistral respondió con un problema (${r.status}): ${String(j?.message ?? 'respuesta inesperada').slice(0, 200)}`)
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
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('Mistral: la pregunta está vacía.')
  const modelo = o.modelo?.trim() || env.MISTRAL_MODELO?.trim() || MODELO_POR_DEFECTO
  if (!/^[\w.:/-]{1,100}$/.test(modelo)) throw new Error('Mistral: el nombre del modelo no es válido (revisa MISTRAL_MODELO).')
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, ...(o.maxTokens ? { max_tokens: Math.min(Math.max(1, Math.floor(o.maxTokens)), 32_000) } : {}) })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('Mistral: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
