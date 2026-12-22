/**
 * IA con Gemini, la API de Google AI Studio, por su entrada compatible con OpenAI
 * (https://aistudio.google.com/docs/openai). Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app:
 * la clave nunca debe llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/gemini.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Capa gratis (revisado 2026-12-21, https://aistudio.google.com/docs/pricing y /docs/rate-limits): varios modelos de
 * texto no cobran en la capa gratis (gemini-helium, gemini-3.8-flash, gemini-3.5-flash-lite y otros). Los números
 * exactos de preguntas por minuto y por día de cada modelo se ven en tu proyecto en AI Studio (cambian seguido; no
 * están en la página pública: pendiente). Los límites son por proyecto, no por clave; el tope del día se reinicia a
 * medianoche de California (hora del Pacífico). Al pasarse responde 429 (RESOURCE_EXHAUSTED).
 * Importante sobre tus datos (https://aistudio.google.com/docs/terms): en lo gratis, Google usa lo que mandas y lo que
 * responde para mejorar sus productos, y puede leerlo una persona. No mandes datos personales, privados ni
 * confidenciales. Si tu app la usan personas de la Unión Europea, Suiza o el Reino Unido, Google solo permite la
 * versión pagada (proyecto con facturación activa). Usa un solo proyecto: no abras otros para juntar límites.
 *
 * Claves en .env: GEMINI_API_KEY (obligatoria). GEMINI_MODELO (opcional; si no, gemini-helium).
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

export const MODELO_POR_DEFECTO = 'gemini-helium'

function base(env: Env) {
  const u = env.GEMINI_URL?.trim()
  return `${u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://generativelanguage.googleapis.com'}/v1beta/openai`
}
function limite(espera: string | null) {
  const s = Number(espera)
  const cuando = Number.isFinite(s) && s > 0 ? `Espera unos ${Math.ceil(s)} segundos y vuelve a intentar.` : 'Espera un minuto; si fue el tope del día, se reinicia a medianoche de California.'
  return `Gemini: llegaste al límite gratis de tu proyecto (lo ves en AI Studio). ${cuando} No abras otros proyectos ni cuentas para saltártelo.`
}

interface ErrorGoogle { code?: number | string; status?: string; message?: string }
async function pedir<T>(env: Env, ruta: string, cuerpo?: unknown): Promise<T> {
  const clave = env.GEMINI_API_KEY?.trim()
  if (!clave) throw new Error('Gemini: falta GEMINI_API_KEY en .env (se crea en aistudio.google.com, en «Get API key»).')
  const r = await fetch(`${base(env)}${ruta}`, {
    method: cuerpo === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(60_000),
  })
  const crudo = (await r.json().catch(() => null)) as unknown
  // Google a veces manda el error dentro de una lista: [{ error: {…} }]
  const j = (Array.isArray(crudo) ? crudo[0] : crudo) as (T & { error?: ErrorGoogle }) | null
  const e = j?.error
  const codigo = Number(e?.code)
  if (r.status === 429 || codigo === 429 || e?.status === 'RESOURCE_EXHAUSTED') throw new Error(limite(r.headers.get('retry-after')))
  if (r.status === 401 || codigo === 401 || /API key not valid|API_KEY_INVALID/i.test(e?.message ?? '')) throw new Error('Gemini no reconoce la clave: revisa GEMINI_API_KEY en .env.')
  if (!r.ok || !j || e) throw new Error(`Gemini respondió con un problema (${r.status}): ${String(e?.message ?? 'respuesta inesperada').slice(0, 200)}`)
  return j
}

/** Los modelos que tu clave puede usar (ids sin el prefijo «models/»). */
export async function modelos(env: Env = process.env): Promise<string[]> {
  const j = await pedir<{ data?: { id: string }[] }>(env, '/models')
  return (j.data ?? []).map((m) => m.id.replace(/^models\//, ''))
}

/** Le pregunta a la IA. `pregunta`: un texto o la conversación completa. */
export async function preguntarIA(pregunta: string | Mensaje[], o: { modelo?: string; maxTokens?: number } = {}, env: Env = process.env): Promise<{ texto: string; modelo: string }> {
  const mensajes: Mensaje[] = typeof pregunta === 'string' ? [{ role: 'user', content: pregunta }] : pregunta
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('Gemini: la pregunta está vacía.')
  const modelo = o.modelo?.trim() || env.GEMINI_MODELO?.trim() || MODELO_POR_DEFECTO
  if (!/^[\w.:/-]{1,100}$/.test(modelo)) throw new Error('Gemini: el nombre del modelo no es válido (revisa GEMINI_MODELO).')
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, ...(o.maxTokens ? { max_tokens: Math.min(Math.max(1, Math.floor(o.maxTokens)), 32_000) } : {}) })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('Gemini: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
