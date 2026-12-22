/**
 * n8n (https://docs.n8n.io): un programa para armar automatizaciones con cajitas conectadas, por ejemplo «cuando llega
 * un pedido, avisa por WhatsApp y anótalo en una planilla». Lo agregó Puzel desde la Tienda de conexiones. Va en el
 * servidor de tu app: las claves nunca deben llegar al navegador.
 *
 *   import { llamarFlujo } from './conexiones/n8n.ts'
 *   await llamarFlujo('pedido-nuevo', { pedido: 'pedido-12', total: 15990 })
 *   // en n8n: un flujo que empieza con la cajita «Webhook», ruta «pedido-nuevo», método POST, y publicado
 *
 * Cómo se conecta tu app con n8n:
 * - llamarFlujo(ruta, datos): manda datos a la cajita «Webhook» de un flujo. Dirección de producción
 *   <tu-n8n>/webhook/<ruta> (funciona cuando el flujo está publicado). Con { prueba: true } usa
 *   <tu-n8n>/webhook-test/<ruta>, que solo escucha 120 segundos después de tocar «Listen for Test Event» en el editor.
 *   La respuesta depende de cómo configuraste la cajita: «Immediately» contesta al tiro que el flujo partió; «When Last
 *   Node Finishes» devuelve lo que sale del último paso.
 * - flujos(), ejecuciones(), ejecucion(id): leen tu n8n con su API pública (necesita N8N_API_KEY).
 *
 * Claves en .env: N8N_URL (obligatoria: la dirección de tu n8n, por ejemplo https://tu-nombre.app.n8n.cloud o
 * http://localhost:5678 si lo instalaste en tu computador). Para proteger el webhook (recomendado): en la cajita
 * Webhook elige «Header Auth» y pon el mismo nombre de cabecera en N8N_WEBHOOK_CABECERA y el valor en N8N_WEBHOOK_CLAVE.
 * N8N_API_KEY (opcional): se crea en n8n, Settings > n8n API > Create an API key.
 *
 * Gratis y límites (revisado 2026-12-21): instalarlo uno mismo (Docker o npm) se prueba gratis en tu computador. La
 * API pública está en todas las versiones instaladas por uno mismo, y en la nube solo en los planes Starter, Pro y
 * Enterprise: NO en la prueba gratis de la nube. Un webhook recibe hasta 16 MB por llamada. La API devuelve hasta 250
 * resultados por página. Licencia de n8n: «Sustainable Use» (no es software libre; los límites de uso comercial están
 * pendientes de confirmar).
 */
import { Buffer } from 'node:buffer'

type Env = Record<string, string | undefined>

/**
 * La dirección de TU n8n (no es una fija: cada persona tiene la suya). Por seguridad: https, o http solo en este
 * computador; sin usuario ni clave dentro de la dirección.
 */
export function direccionN8n(env: Env = process.env): string {
  const u = env.N8N_URL?.trim().replace(/\/+$/, '')
  if (!u) throw new Error('n8n: falta N8N_URL en .env (la dirección de tu n8n, por ejemplo https://tu-nombre.app.n8n.cloud).')
  let url: URL
  try {
    url = new URL(u)
  } catch {
    throw new Error('n8n: N8N_URL no es una dirección válida.')
  }
  const local = url.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(url.hostname)
  if (!(url.protocol === 'https:' || local) || url.username || url.password || url.search || url.hash) throw new Error('n8n: N8N_URL tiene que empezar con https:// (o http://localhost si n8n está en tu computador), sin usuario, clave ni «?».')
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

/** La ruta que pusiste en la cajita Webhook (letras, números, - _ . / y :parámetros), sin «..». */
function rutaValida(ruta: string) {
  const r = String(ruta ?? '').trim().replace(/^\/+/, '')
  if (!/^[A-Za-z0-9_.:-]+(\/[A-Za-z0-9_.:-]+)*$/.test(r) || r.length > 200 || r.split('/').some((x) => x === '..' || x === '.')) throw new Error('n8n: la ruta del webhook va como la pusiste en la cajita Webhook, por ejemplo «pedido-nuevo».')
  return r
}

export interface OpcionesFlujo {
  /** Usa la dirección de prueba (webhook-test): solo escucha 120 segundos tras «Listen for Test Event». */
  prueba?: boolean
  metodo?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Cuánto esperar la respuesta (máx. 120 s; por defecto 30 s). */
  esperarMs?: number
}

/** Llama a la cajita «Webhook» de un flujo de n8n con tus datos. Devuelve lo que responda n8n (JSON o texto). */
export async function llamarFlujo(ruta: string, datos: Record<string, unknown> = {}, o: OpcionesFlujo = {}, env: Env = process.env): Promise<unknown> {
  const metodo = o.metodo ?? 'POST'
  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(metodo)) throw new Error('n8n: el método va como GET, POST, PUT, PATCH o DELETE.')
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('n8n: los datos van como un objeto, por ejemplo { pedido: "pedido-12" }.')
  let cuerpo = ''
  let url = `${direccionN8n(env)}/${o.prueba ? 'webhook-test' : 'webhook'}/${rutaValida(ruta)}`
  if (metodo === 'GET' || metodo === 'DELETE') {
    const q = new URLSearchParams(Object.entries(datos).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
    if ([...q].length) url += `?${q}`
  } else {
    cuerpo = JSON.stringify(datos)
    if (Buffer.byteLength(cuerpo) > 16 * 1024 * 1024) throw new Error('n8n: los datos pesan más de 16 MB, lo máximo que recibe un webhook de n8n.')
  }
  const clave = env.N8N_WEBHOOK_CLAVE?.trim()
  const cabecera = env.N8N_WEBHOOK_CABECERA?.trim() || 'Authorization'
  if (clave && !/^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,100}$/.test(cabecera)) throw new Error('n8n: N8N_WEBHOOK_CABECERA no es un nombre de cabecera válido.')
  const plazo = Math.min(Math.max(1_000, Math.floor(o.esperarMs ?? 30_000)), 120_000)
  const r = await fetch(url, {
    method: metodo,
    headers: { accept: 'application/json', ...(cuerpo ? { 'content-type': 'application/json' } : {}), ...(clave ? { [cabecera]: clave } : {}) },
    ...(cuerpo ? { body: cuerpo } : {}),
    redirect: 'error',
    signal: AbortSignal.timeout(plazo),
  })
  const texto = await r.text().catch(() => '')
  let j: unknown = texto
  try {
    j = texto ? JSON.parse(texto) : null
  } catch {}
  // n8n contesta los errores con { code, message }: se mira también dentro de una respuesta 200
  const err = j && typeof j === 'object' && !Array.isArray(j) && typeof (j as { code?: unknown }).code === 'number' && typeof (j as { message?: unknown }).message === 'string' ? (j as { code: number; message: string }) : null
  const estado = r.ok && err && err.code >= 400 ? err.code : r.status
  if (estado === 404) throw new Error(o.prueba ? 'n8n: el webhook de prueba no está escuchando. En el editor toca «Listen for Test Event» y vuelve a llamar antes de 120 segundos.' : 'n8n: no hay un flujo publicado con esa ruta y ese método. Revisa la ruta de la cajita Webhook y publica el flujo.')
  if (estado === 401 || estado === 403) throw new Error('n8n no aceptó la llamada: revisa N8N_WEBHOOK_CABECERA y N8N_WEBHOOK_CLAVE (tienen que ser iguales a las de la cajita Webhook) o la lista de IP permitidas.')
  if (estado === 413) throw new Error('n8n: los datos pesan demasiado para tu n8n.')
  if (estado >= 400) throw new Error(`n8n respondió con un problema (${estado}): ${err?.message ?? 'el flujo falló'}`)
  return j
}

async function api<T>(ruta: string, q: Record<string, string | undefined>, env: Env): Promise<T> {
  const clave = env.N8N_API_KEY?.trim()
  if (!clave) throw new Error('n8n: falta N8N_API_KEY en .env (se crea en tu n8n, Settings > n8n API; en la nube no está en la prueba gratis).')
  const p = new URLSearchParams(Object.entries(q).filter((x): x is [string, string] => !!x[1]))
  const r = await fetch(`${direccionN8n(env)}/api/v1${ruta}${[...p].length ? `?${p}` : ''}`, {
    headers: { accept: 'application/json', 'X-N8N-API-KEY': clave },
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { message?: string; code?: number }) | null
  const estado = r.ok && j && typeof j.code === 'number' && j.code >= 400 ? j.code : r.status
  if (estado === 401 || estado === 403) throw new Error('n8n no reconoce la clave de la API: revisa N8N_API_KEY en .env (puede haber vencido o no tener permiso para esto).')
  if (estado === 429) throw new Error('n8n: demasiadas llamadas a la API seguidas. Espera un rato.')
  if (estado === 404) throw new Error('n8n: eso no existe en tu n8n.')
  if (!r.ok || !j || estado >= 400) throw new Error(`n8n respondió con un problema (${estado}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}
const limite = (n?: number) => (n === undefined ? undefined : String(Math.min(Math.max(1, Math.floor(n)), 250)))

export interface Flujo { id: string; nombre: string; publicado: boolean }
/** Tus flujos (hasta 250 por página; `siguiente` sirve para pedir la página que sigue). */
export async function flujos(o: { soloPublicados?: boolean; limite?: number; siguiente?: string } = {}, env: Env = process.env): Promise<{ flujos: Flujo[]; siguiente: string | null }> {
  const j = await api<{ data?: { id: string; name: string; active?: boolean; activeVersionId?: string | null }[]; nextCursor?: string | null }>('/workflows', { active: o.soloPublicados ? 'true' : undefined, limit: limite(o.limite), cursor: o.siguiente }, env)
  // `active` está en desuso: n8n recomienda mirar si activeVersionId tiene valor
  return { flujos: (j.data ?? []).map((w) => ({ id: w.id, nombre: w.name, publicado: w.activeVersionId != null ? true : !!w.active })), siguiente: j.nextCursor ?? null }
}

export const ESTADOS = ['canceled', 'crashed', 'error', 'new', 'running', 'success', 'unknown', 'waiting'] as const
export interface Ejecucion { id: string; flujo: string; estado: string; modo: string; inicio: string | null; fin: string | null }
const ejec = (e: { id: number | string; workflowId: number | string; status?: string; mode?: string; startedAt?: string | null; stoppedAt?: string | null }): Ejecucion => ({ id: String(e.id), flujo: String(e.workflowId), estado: e.status ?? 'unknown', modo: e.mode ?? '', inicio: e.startedAt ?? null, fin: e.stoppedAt ?? null })

/** Las últimas veces que corrieron tus flujos (para ver si alguno falló: estado 'error'). */
export async function ejecuciones(o: { flujo?: string; estado?: (typeof ESTADOS)[number]; limite?: number; siguiente?: string } = {}, env: Env = process.env): Promise<{ ejecuciones: Ejecucion[]; siguiente: string | null }> {
  if (o.estado && !ESTADOS.includes(o.estado)) throw new Error(`n8n: el estado va como uno de estos: ${ESTADOS.join(', ')}.`)
  if (o.flujo && !/^[A-Za-z0-9_-]{1,64}$/.test(o.flujo)) throw new Error('n8n: el id del flujo no tiene el formato esperado.')
  const j = await api<{ data?: Parameters<typeof ejec>[0][]; nextCursor?: string | null }>('/executions', { workflowId: o.flujo, status: o.estado, limit: limite(o.limite), cursor: o.siguiente }, env)
  return { ejecuciones: (j.data ?? []).map(ejec), siguiente: j.nextCursor ?? null }
}

/** Una ejecución por su id (un número). */
export async function ejecucion(id: string | number, env: Env = process.env): Promise<Ejecucion> {
  if (!/^[1-9]\d{0,15}$/.test(String(id))) throw new Error('n8n: el id de la ejecución es un número.')
  return ejec(await api(`/executions/${id}`, {}, env))
}
