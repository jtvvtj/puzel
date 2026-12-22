/**
 * Cobros con Flow (Chile): Webpay, Mach, Servipag y otros medios con una sola integración. Lo agregó Puzel desde la
 * Tienda de conexiones. Documentación oficial: https://www.flow.cl/docs/api.html · Va en el servidor de tu app: la
 * llave secreta nunca debe llegar al navegador.
 *
 *   import { crearPago, confirmarPago, leerToken, primeraVez } from './conexiones/flow.ts'
 *   const p = await crearPago({ orden: 'pedido-12', asunto: 'Pedido 12', monto: 15990, correo: 'cliente@correo.cl', confirmarEn: 'https://tu.app/api/flow/aviso', volverA: 'https://tu.app/gracias' })
 *   // manda a la persona a p.irA. Flow avisa por POST a `confirmarEn` con un token:
 *   const r = await confirmarPago(leerToken(cuerpo), { orden: 'pedido-12', monto: 15990 })
 *   if (r.pagado && primeraVez(r.clave)) entregar()
 *   // a `volverA` la persona vuelve con el mismo token: si ahí también confirmas, usa el mismo if. r.clave es una por
 *   // pago (el número de orden de Flow, sale de su respuesta firmada), así la vuelta y el aviso no entregan dos veces.
 *
 * Cómo se confirma: el aviso de Flow solo trae un `token`; el resultado se pide a Flow con payment/getStatus, firmado
 * con tu llave secreta. Así nadie puede inventar un aviso de pago: sin tu llave no hay respuesta válida.
 * Cada llamada lleva la firma `s`: HMAC-SHA256 (en hexadecimal) de los parámetros ordenados por nombre y pegados como
 * nombre+valor, con FLOW_SECRET_KEY como llave (revisado 2026-12-21 en la documentación oficial).
 *
 * Claves en .env:
 *   FLOW_API_KEY y FLOW_SECRET_KEY (obligatorias): en tu cuenta Flow, «Mis datos». Para pruebas, crea una cuenta en
 *   sandbox.flow.cl y sácalas de https://sandbox.flow.cl/app/web/misDatos.php (no cobra nada).
 *   FLOW_AMBIENTE: vacío o «sandbox» = pruebas en sandbox.flow.cl; «produccion» = cobros de verdad en www.flow.cl.
 * Costo: Flow cobra una comisión por cada pago (ver flow.cl). El sandbox es gratis.
 */
import { createHmac } from 'node:crypto'

const SANDBOX = 'https://sandbox.flow.cl/api'
const PRODUCCION = 'https://www.flow.cl/api'
type Env = Record<string, string | undefined>

export interface ConfigFlow { apiKey: string; secreto: string; url: string; produccion: boolean }
export function configFlow(env: Env = process.env): ConfigFlow {
  const amb = env.FLOW_AMBIENTE?.trim() ?? ''
  if (amb && amb !== 'sandbox' && amb !== 'produccion') throw new Error('Flow: FLOW_AMBIENTE va vacío, «sandbox» o «produccion».')
  const produccion = amb === 'produccion'
  const apiKey = env.FLOW_API_KEY?.trim()
  const secreto = env.FLOW_SECRET_KEY?.trim()
  const donde = produccion ? 'flow.cl, en «Mis datos»' : 'sandbox.flow.cl, en «Mis datos» (cuenta de pruebas gratis)'
  if (!apiKey) throw new Error(`Flow: falta FLOW_API_KEY en .env (se saca en ${donde}).`)
  if (!secreto) throw new Error(`Flow: falta FLOW_SECRET_KEY en .env (se saca en ${donde}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.FLOW_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { apiKey, secreto, url, produccion }
}

/** La firma de Flow: parámetros ordenados por nombre, pegados nombre+valor, HMAC-SHA256 en hexadecimal (sin `s`). */
export function firmarFlow(params: Record<string, string | number>, secreto: string): string {
  const texto = Object.keys(params).filter((k) => k !== 's').sort().map((k) => `${k}${params[k]}`).join('')
  return createHmac('sha256', secreto).update(texto).digest('hex')
}

async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, params: Record<string, string | number>, env: Env): Promise<T> {
  const c = configFlow(env)
  const todos: Record<string, string | number> = { ...params, apiKey: c.apiKey }
  const cuerpo = new URLSearchParams(Object.entries(todos).map(([k, v]) => [k, String(v)]))
  cuerpo.set('s', firmarFlow(todos, c.secreto))
  const r = await fetch(metodo === 'GET' ? `${c.url}${ruta}?${cuerpo}` : `${c.url}${ruta}`, {
    method: metodo,
    headers: metodo === 'POST' ? { 'content-type': 'application/x-www-form-urlencoded' } : {},
    ...(metodo === 'POST' ? { body: cuerpo.toString() } : {}),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { code?: number; message?: string }) | null
  if (r.status === 429) throw new Error('Flow: demasiadas llamadas seguidas. Espera un momento y vuelve a intentar.')
  // Flow responde los errores con { code, message } (400 = error del API, 401 = error de negocio)
  if (!r.ok || !j || (j.code !== undefined && j.message !== undefined)) {
    const msg = j?.message ?? 'respuesta inesperada'
    if (r.status === 401 || /apikey|signature|firma/i.test(msg)) throw new Error(`Flow no aceptó tus claves (${r.status}): ${msg}. Revisa FLOW_API_KEY y FLOW_SECRET_KEY (y que sean del mismo ambiente).`)
    throw new Error(`Flow respondió con un problema (${r.status}): ${msg}`)
  }
  return j
}

const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const URL_OK = (u: string) => /^https?:\/\/\S+$/.test(u) && u.length <= 500

export interface NuevoPago {
  /** Tu número de pedido (único por pago). */
  orden: string
  /** Lo que se cobra, como lo verá la persona. */
  asunto: string
  /** En pesos chilenos, entero (sin decimales). */
  monto: number
  /** Correo de quien paga (Flow lo pide). */
  correo: string
  /** Dirección de tu servidor donde Flow avisa el pago (POST con token). Tiene que verse desde internet. */
  confirmarEn: string
  /** Dirección a la que vuelve la persona después de pagar. */
  volverA: string
  /** Medio de pago (número que ves en «Mis datos»). 9 = todos. Sin él, Flow deja elegir. */
  medio?: number
  /** Segundos hasta que el cobro vence. Sin él, no vence. */
  venceEn?: number
  /** Datos extra que te devuelve Flow al confirmar (se mandan como JSON). */
  extra?: Record<string, string>
}

/** Crea la orden de pago. `irA` es la dirección a la que mandas a la persona. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ token: string; url: string; ordenFlow: number; irA: string }> {
  // largos máximos de orden y asunto: la documentación no los dice; estos topes son de Puzel, para no mandar basura
  if (!/^[A-Za-z0-9_.:-]{1,45}$/.test(p.orden ?? '')) throw new Error('Flow: la orden va sin espacios (letras, números, guiones), de 1 a 45 caracteres.')
  if (!p.asunto?.trim() || p.asunto.length > 255) throw new Error('Flow: el asunto es obligatorio y de 255 caracteres como máximo.')
  if (!Number.isInteger(p.monto) || p.monto <= 0) throw new Error('Flow: el monto va en pesos chilenos, entero (sin decimales) y mayor que cero.')
  if (!CORREO.test(p.correo ?? '')) throw new Error('Flow: el correo de quien paga no es válido.')
  if (!URL_OK(p.confirmarEn) || !URL_OK(p.volverA)) throw new Error('Flow: confirmarEn y volverA tienen que ser direcciones http(s) completas.')
  if (p.medio !== undefined && (!Number.isInteger(p.medio) || p.medio < 1)) throw new Error('Flow: el medio de pago es un número entero (9 = todos).')
  if (p.venceEn !== undefined && (!Number.isInteger(p.venceEn) || p.venceEn <= 0)) throw new Error('Flow: venceEn va en segundos, entero y mayor que cero.')
  const params: Record<string, string | number> = {
    commerceOrder: p.orden,
    subject: p.asunto.trim(),
    currency: 'CLP',
    amount: p.monto,
    email: p.correo.trim(),
    urlConfirmation: p.confirmarEn,
    urlReturn: p.volverA,
    ...(p.medio !== undefined ? { paymentMethod: p.medio } : {}),
    ...(p.venceEn !== undefined ? { timeout: p.venceEn } : {}),
    ...(p.extra ? { optional: JSON.stringify(p.extra) } : {}),
  }
  const r = await llamar<{ url?: string; token?: string; flowOrder?: number }>('POST', '/payment/create', params, env)
  if (!r.url || !r.token) throw new Error('Flow: la respuesta no trajo la dirección de pago.')
  return { token: r.token, url: r.url, ordenFlow: Number(r.flowOrder), irA: `${r.url}?token=${encodeURIComponent(r.token)}` }
}

/** Saca el token del aviso de Flow (formulario POST) o de la vuelta (query). Lanza error si no viene o es raro. */
export function leerToken(p: URLSearchParams | Record<string, unknown> | string): string {
  const q = typeof p === 'string' ? new URLSearchParams(p) : p
  const token = q instanceof URLSearchParams ? q.get('token') : q.token
  if (typeof token !== 'string' || !/^[A-Za-z0-9]{10,100}$/.test(token)) throw new Error('Flow: el aviso no trae un token válido.')
  return token
}

const ESTADOS = { 1: 'pendiente', 2: 'pagado', 3: 'rechazado', 4: 'anulado' } as const
export interface ResultadoPago {
  pagado: boolean
  estado: 'pendiente' | 'pagado' | 'rechazado' | 'anulado' | 'desconocido'
  orden: string
  ordenFlow: number
  monto: number
  moneda: string
  correo?: string
  medio?: string
  fechaPago?: string
  /** Una por pago (el número de orden de Flow, sale de lo que respondió Flow): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
interface EstadoFlow { flowOrder: number; commerceOrder: string; status: number; amount: number; currency: string; payer?: string; paymentData?: { media?: string | null; date?: string | null } }
const resultado = (j: EstadoFlow): ResultadoPago => ({
  pagado: j.status === 2,
  estado: ESTADOS[j.status as 1 | 2 | 3 | 4] ?? 'desconocido',
  orden: j.commerceOrder,
  ordenFlow: j.flowOrder,
  monto: Number(j.amount),
  moneda: j.currency,
  correo: j.payer,
  medio: j.paymentData?.media ?? undefined,
  fechaPago: j.paymentData?.date ?? undefined,
  clave: `flow:${j.flowOrder}`,
})

/**
 * Pide a Flow cómo quedó el pago del token que llegó en el aviso. Si le pasas lo que esperabas (orden y monto), revisa
 * que calce: si no, lanza error (alguien podría estar mandando el token de otro pago). Responde 200 a Flow siempre que
 * lo hayas recibido; Flow puede avisar más de una vez: entrega solo si pagado y primeraVez(r.clave).
 */
export async function confirmarPago(token: string, esperado: { orden?: string; monto?: number } = {}, env: Env = process.env): Promise<ResultadoPago> {
  const t = leerToken({ token })
  const r = resultado(await llamar<EstadoFlow>('GET', '/payment/getStatus', { token: t }, env))
  if (esperado.orden !== undefined && r.orden !== esperado.orden) throw new Error(`Flow: el pago es de la orden ${r.orden}, no de ${esperado.orden}. No lo marques pagado.`)
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`Flow: el monto pagado (${r.monto}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  return r
}

/** Cómo va el pago de una orden tuya (sirve si no llegó el aviso). */
export async function estadoPorOrden(orden: string, env: Env = process.env): Promise<ResultadoPago> {
  if (!/^[A-Za-z0-9_.:-]{1,45}$/.test(orden ?? '')) throw new Error('Flow: la orden no tiene el formato esperado.')
  return resultado(await llamar<EstadoFlow>('GET', '/payment/getStatusByCommerceId', { commerceId: orden }, env))
}

/**
 * Flow puede avisar más de una vez, y la persona vuelve a `volverA` con el mismo token. primeraVez(clave) dice
 * true solo la primera. Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la
 * clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
