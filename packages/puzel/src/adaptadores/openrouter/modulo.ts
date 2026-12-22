/**
 * IA con OpenRouter (https://openrouter.ai/docs): una clave para muchos modelos. Lo agregó Puzel desde la Tienda de
 * conexiones. Va en el servidor de tu app: la clave nunca debe llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/openrouter.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Por defecto SOLO usa modelos gratis (los que terminan en «:free»). Límites de los gratis (revisado 2026-12-21,
 * https://openrouter.ai/docs/api-reference/limits): 20 pedidos por minuto y 50 al día; 1.000 al día si alguna vez
 * compraste 10 dólares de crédito. Al pasarse responde 429.
 * Importante: una cuenta por persona. Los términos de OpenRouter prohíben abrir varias cuentas para saltarse los
 * límites, y cierran todas. Algunos modelos gratis guardan o entrenan con lo que les mandas: no mandes datos
 * personales de tus clientes.
 *
 * Claves en .env: OPENROUTER_API_KEY (obligatoria). OPENROUTER_MODELO (opcional, p. ej. un id que termine en :free;
 * si no, se elige el primer modelo gratis de la lista). OPENROUTER_PERMITIR_PAGO=si para dejar usar modelos que cobran.
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

function base(env: Env) {
  const u = env.OPENROUTER_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://openrouter.ai'
}
const esGratis = (id: string) => id.endsWith(':free')
const LIMITE = 'OpenRouter: llegaste al límite de los modelos gratis (20 por minuto y 50 al día; 1.000 al día si compraste 10 dólares de crédito alguna vez). Espera un rato. No abras otra cuenta: está prohibido y cierran todas.'

async function pedir<T>(env: Env, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = env.OPENROUTER_API_KEY?.trim()
  if (!clave) throw new Error('OpenRouter: falta OPENROUTER_API_KEY en .env (se crea en openrouter.ai, en Keys).')
  const r = await fetch(`${base(env)}/api/v1${ruta}`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json', ...(env.OPENROUTER_APP?.trim() ? { 'X-Title': env.OPENROUTER_APP.trim().slice(0, 80) } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(60_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: { code?: number; message?: string } }) | null
  // a veces el error viene dentro de una respuesta 200: se mira también error.code
  const estado = r.ok && typeof j?.error?.code === 'number' ? j.error.code : r.status
  if (estado === 429) throw new Error(LIMITE)
  if (estado === 401) throw new Error('OpenRouter no reconoce la clave: revisa OPENROUTER_API_KEY en .env.')
  if (estado === 402) throw new Error('OpenRouter: ese modelo cobra y no tienes crédito. Usa un modelo que termine en :free.')
  if (!r.ok || !j || j.error) throw new Error(`OpenRouter respondió con un problema (${r.status}): ${j?.error?.message ?? 'respuesta inesperada'}`)
  return j
}

let gratisGuardados: { ids: string[]; hasta: number } | null = null
/** Los modelos gratis disponibles hoy (cambian seguido; se recuerdan una hora). */
export async function modelosGratis(env: Env = process.env): Promise<string[]> {
  if (gratisGuardados && gratisGuardados.hasta > Date.now() && !env.OPENROUTER_URL) return gratisGuardados.ids
  const j = await pedir<{ data: { id: string }[] }>(env, '/models')
  const ids = j.data.map((m) => m.id).filter(esGratis)
  if (!env.OPENROUTER_URL) gratisGuardados = { ids, hasta: Date.now() + 3_600_000 }
  return ids
}

/** Le pregunta a la IA. `pregunta`: un texto o la conversación completa. */
export async function preguntarIA(pregunta: string | Mensaje[], o: { modelo?: string; maxTokens?: number } = {}, env: Env = process.env): Promise<{ texto: string; modelo: string }> {
  const mensajes: Mensaje[] = typeof pregunta === 'string' ? [{ role: 'user', content: pregunta }] : pregunta
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('OpenRouter: la pregunta está vacía.')
  let modelo = o.modelo ?? env.OPENROUTER_MODELO?.trim() ?? ''
  if (modelo && !esGratis(modelo) && env.OPENROUTER_PERMITIR_PAGO?.trim() !== 'si') throw new Error(`OpenRouter: «${modelo}» no es gratis. Usa uno que termine en :free, o pon OPENROUTER_PERMITIR_PAGO=si si quieres pagar.`)
  if (!modelo) modelo = (await modelosGratis(env))[0] ?? ''
  if (!modelo) throw new Error('OpenRouter: hoy no hay modelos gratis disponibles. Prueba más tarde.')
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, ...(o.maxTokens ? { max_tokens: Math.min(Math.max(1, Math.floor(o.maxTokens)), 32_000) } : {}) })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('OpenRouter: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
