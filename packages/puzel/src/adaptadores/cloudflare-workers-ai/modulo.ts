/**
 * IA con Cloudflare Workers AI por su entrada compatible con OpenAI
 * (https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/). Lo agregó Puzel desde la Tienda
 * de conexiones. Va en el servidor de tu app: el token nunca debe llegar al navegador.
 *
 *   import { preguntarIA } from './conexiones/cloudflare-ia.ts'
 *   const r = await preguntarIA('Resume este pedido en una frase: …')   // r.texto
 *
 * Capa gratis (revisado 2026-12-21, https://developers.cloudflare.com/workers-ai/platform/pricing/): 10.000 «neuronas»
 * gratis al día (la unidad con que Cloudflare mide el uso), en el plan gratis y en el pagado; se reinicia a las 00:00
 * UTC. En el plan gratis, al gastarlas, las preguntas fallan hasta el día siguiente (429, código 3036); para seguir
 * hay que pasar al plan pagado. Además hay un tope de 300 preguntas por minuto en los modelos de texto
 * (https://developers.cloudflare.com/workers-ai/platform/limits/). Si Cloudflare está lleno responde 429 con código
 * 3040: basta con reintentar (https://developers.cloudflare.com/workers-ai/platform/errors/).
 * Datos: Cloudflare no usa lo que mandas ni lo que responde para entrenar modelos
 * (https://developers.cloudflare.com/workers-ai/platform/data-usage/); cada modelo tiene además su propia licencia.
 * No mandes datos personales de tus clientes. Usa una sola cuenta: no abras otras para juntar neuronas gratis.
 *
 * Claves en .env: CLOUDFLARE_ACCOUNT_ID (obligatoria; Workers AI → «Use REST API»). CLOUDFLARE_API_TOKEN (obligatoria;
 * plantilla «Workers AI», o permisos «Workers AI - Read» y «Workers AI - Edit»). CLOUDFLARE_MODELO (opcional; si no,
 * @cf/meta/llama-3.1-8b-instruct).
 */
type Env = Record<string, string | undefined>
export interface Mensaje { role: 'system' | 'user' | 'assistant'; content: string }

export const MODELO_POR_DEFECTO = '@cf/meta/llama-3.1-8b-instruct'

function base(env: Env) {
  const u = env.CLOUDFLARE_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://api.cloudflare.com'
}
const SIN_NEURONAS = 'Cloudflare: se acabaron las 10.000 neuronas gratis de hoy. Vuelven a las 00:00 UTC (las 21:00 en Argentina). Para seguir hoy hay que pasar al plan pagado de Workers. No abras otra cuenta para saltártelo.'
const LLENO = 'Cloudflare: el servicio está lleno en este momento. Espera unos segundos y vuelve a intentar.'
const POR_MINUTO = 'Cloudflare: llegaste al límite de preguntas por minuto (300 en los modelos de texto). Espera un minuto y vuelve a intentar. No abras otra cuenta para saltártelo.'

interface ErrorCf { code?: number | string; message?: string }
async function pedir<T>(env: Env, ruta: string, cuerpo: unknown): Promise<T> {
  const cuenta = env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const token = env.CLOUDFLARE_API_TOKEN?.trim()
  if (!cuenta) throw new Error('Cloudflare: falta CLOUDFLARE_ACCOUNT_ID en .env (en el panel de Cloudflare: Workers AI → «Use REST API»).')
  if (!/^[A-Za-z0-9]{1,64}$/.test(cuenta)) throw new Error('Cloudflare: CLOUDFLARE_ACCOUNT_ID no parece válido (son solo letras y números).')
  if (!token) throw new Error('Cloudflare: falta CLOUDFLARE_API_TOKEN en .env (en el panel: Workers AI → «Use REST API» → crear token de Workers AI).')
  const r = await fetch(`${base(env)}/client/v4/accounts/${cuenta}/ai/v1${ruta}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(60_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { success?: boolean; errors?: ErrorCf[]; error?: ErrorCf | string }) | null
  // dos formas de error: la de la API de Cloudflare ({ success: false, errors: [{ code, message }] }) y la de OpenAI
  const errores: ErrorCf[] = [...(j?.errors ?? []), ...(j?.error && typeof j.error === 'object' ? [j.error] : [])]
  const codigos = errores.map((e) => Number(e.code))
  if (codigos.includes(3036)) throw new Error(SIN_NEURONAS)
  if (codigos.includes(3040)) throw new Error(LLENO)
  if (r.status === 429 || codigos.includes(429)) throw new Error(POR_MINUTO)
  if (r.status === 401 || r.status === 403 || codigos.includes(10000) || codigos.includes(401)) throw new Error('Cloudflare no acepta el token o la cuenta: revisa CLOUDFLARE_API_TOKEN (con permiso de Workers AI) y CLOUDFLARE_ACCOUNT_ID en .env.')
  if (!r.ok || !j || j.success === false || errores.length || typeof j.error === 'string') {
    const m = errores[0]?.message ?? (typeof j?.error === 'string' ? j.error : 'respuesta inesperada')
    throw new Error(`Cloudflare respondió con un problema (${r.status}): ${String(m).slice(0, 200)}`)
  }
  return j
}

/** Le pregunta a la IA. `pregunta`: un texto o la conversación completa. */
export async function preguntarIA(pregunta: string | Mensaje[], o: { modelo?: string; maxTokens?: number } = {}, env: Env = process.env): Promise<{ texto: string; modelo: string }> {
  const mensajes: Mensaje[] = typeof pregunta === 'string' ? [{ role: 'user', content: pregunta }] : pregunta
  if (!mensajes.length || mensajes.some((m) => !m.content?.trim())) throw new Error('Cloudflare: la pregunta está vacía.')
  const modelo = o.modelo?.trim() || env.CLOUDFLARE_MODELO?.trim() || MODELO_POR_DEFECTO
  if (!/^@[\w-]+\/[\w.:/-]{1,100}$/.test(modelo)) throw new Error('Cloudflare: el nombre del modelo no es válido; empieza con @cf/ (revisa CLOUDFLARE_MODELO).')
  const j = await pedir<{ model?: string; choices?: { message?: { content?: string } }[] }>(env, '/chat/completions', { model: modelo, messages: mensajes, ...(o.maxTokens ? { max_tokens: Math.min(Math.max(1, Math.floor(o.maxTokens)), 32_000) } : {}) })
  const texto = j.choices?.[0]?.message?.content
  if (typeof texto !== 'string') throw new Error('Cloudflare: la respuesta vino sin texto.')
  return { texto, modelo: j.model ?? modelo }
}
