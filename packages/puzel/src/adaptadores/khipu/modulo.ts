/**
 * Cobros por transferencia bancaria con Khipu (Chile), API de pagos instantáneos 3.0. Lo agregó Puzel desde la Tienda
 * de conexiones. Documentación oficial: https://docs.khipu.com/en/apis/v3/instant-payments/openapi ·
 * avisos: https://docs.khipu.com/en/payment-solutions/instant-payments/payment-webhook · Va en el servidor de tu app.
 *
 *   import { crearCobro, estadoCobro, leerAviso, primeraVez } from './conexiones/khipu.ts'
 *   const c = await crearCobro({ asunto: 'Pedido 12', monto: 15990, orden: 'pedido-12', volverA: 'https://tu.app/gracias', avisarA: 'https://tu.app/api/khipu/aviso' })
 *   // manda a la persona a c.irA (guarda c.id). Khipu avisa por POST a `avisarA`:
 *   const a = leerAviso(cuerpoCrudo, req.headers['x-khipu-signature'])   // firmado: si no calza, lanza error
 *   const r = await estadoCobro(a.id)
 *   if (r.pagado && r.orden === 'pedido-12' && primeraVez(r.clave)) entregar()
 *   // al volver la persona a `volverA` puedes llamar estadoCobro(c.id) con el mismo if: r.clave es una por cobro (sale
 *   // de Khipu), así la vuelta y el aviso del mismo pago no entregan dos veces.
 *
 * El aviso (versión 3.0) trae los datos del pago y la cabecera x-khipu-signature «t=<milisegundos>,s=<firma>»: la firma
 * es HMAC-SHA256 en base64 de «t.cuerpo» con el secreto de tu cuenta de cobro. leerAviso la revisa en tiempo constante
 * y rechaza avisos de más de 5 minutos (para que no repitan uno viejo). Usa el cuerpo TAL CUAL llegó (texto, sin
 * JSON.parse antes). Khipu reintenta hasta 2 días si no respondes 200: entrega una sola vez con primeraVez(r.clave).
 *
 * Claves en .env:
 *   KHIPU_API_KEY (obligatoria): en khipu.com → Opciones de la cuenta → «Para integrar Khipu a tu sitio web» → API Keys
 *   → «Nueva API Key». Se ve una sola vez: cópiala al tiro.
 *   KHIPU_SECRETO (obligatoria para recibir avisos): el secreto de tu cuenta de cobro, en esas mismas opciones.
 * Pruebas sin plata de verdad: crea una cuenta de cobro de «modo desarrollo» en khipu.com y usa SU API key; los pagos se
 * hacen en DemoBank, un banco de mentira (RUT 11.111.111-1, clave 1234, coordenadas 11 22 33 → pago exitoso).
 * El modo real se elige usando la API key de tu cuenta de cobro normal: no hay otra dirección para pruebas.
 * Costo: Khipu cobra una comisión por pago (ver khipu.com). Revisado 2026-12-21.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>

function base(env: Env) {
  const u = env.KHIPU_URL?.trim()
  return u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u) ? u : 'https://payment-api.khipu.com'
}

async function llamar<T>(metodo: 'GET' | 'POST' | 'DELETE', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const clave = env.KHIPU_API_KEY?.trim()
  if (!clave) throw new Error('Khipu: falta KHIPU_API_KEY en .env (se crea en khipu.com, Opciones de la cuenta, API Keys; para pruebas, usa una cuenta de cobro de modo desarrollo).')
  const r = await fetch(`${base(env)}/v3${ruta}`, {
    method: metodo,
    headers: { 'x-api-key': clave, 'content-type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { message?: string }) | null
  if (r.status === 401 || r.status === 403) throw new Error(`Khipu no reconoce la clave (${r.status}): revisa KHIPU_API_KEY en .env.`)
  if (r.status === 429) throw new Error('Khipu: demasiadas llamadas seguidas. Espera un momento y vuelve a intentar.')
  if (r.status === 404) throw new Error('Khipu: ese cobro no existe.')
  // la forma exacta del cuerpo de error no está en la documentación: se muestra `message` si viene
  if (!r.ok || !j) throw new Error(`Khipu respondió con un problema (${r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}

const URL_OK = (u: string) => /^https:\/\/\S+$/.test(u) && u.length <= 500
const URL_VUELTA = (u: string) => /^https?:\/\/\S+$/.test(u) && u.length <= 500

export interface NuevoCobro {
  /** Lo que se cobra, como lo verá la persona. */
  asunto: string
  /** En pesos chilenos, entero (sin decimales). */
  monto: number
  /** Tu número de pedido: vuelve en el aviso para que sepas qué se pagó. */
  orden: string
  /** A dónde vuelve la persona después de pagar. */
  volverA?: string
  /** A dónde vuelve si se arrepiente. */
  cancelarA?: string
  /** Dirección https de tu servidor donde Khipu avisa el pago (versión 3.0 de avisos, con firma). */
  avisarA?: string
  /** Hasta cuándo se puede pagar (fecha ISO-8601). */
  vence?: string
  /** Correo de quien paga (opcional). */
  correo?: string
}

/** Crea el cobro. `irA` es la dirección a la que mandas a la persona (también vienen la de transferencia simplificada y la de la app). */
export async function crearCobro(c: NuevoCobro, env: Env = process.env): Promise<{ id: string; irA: string; transferenciaSimplificada: string; app: string }> {
  if (!c.asunto?.trim() || c.asunto.length > 255) throw new Error('Khipu: el asunto es obligatorio y de 255 caracteres como máximo.')
  if (!Number.isInteger(c.monto) || c.monto <= 0) throw new Error('Khipu: el monto va en pesos chilenos, entero (sin decimales) y mayor que cero.')
  if (!/^[A-Za-z0-9_.:-]{1,64}$/.test(c.orden ?? '')) throw new Error('Khipu: la orden va sin espacios (letras, números, guiones), de 1 a 64 caracteres.')
  for (const [k, u] of [['volverA', c.volverA], ['cancelarA', c.cancelarA]] as const) if (u !== undefined && !URL_VUELTA(u)) throw new Error(`Khipu: ${k} tiene que ser una dirección http(s) completa.`)
  if (c.avisarA !== undefined && !URL_OK(c.avisarA)) throw new Error('Khipu: avisarA tiene que ser https y verse desde internet (Khipu avisa por HTTPS).')
  if (c.vence !== undefined && Number.isNaN(Date.parse(c.vence))) throw new Error('Khipu: vence tiene que ser una fecha ISO-8601 (por ejemplo 2026-12-31T23:59:00-03:00).')
  if (c.correo !== undefined && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.correo)) throw new Error('Khipu: el correo de quien paga no es válido.')
  const r = await llamar<{ payment_id?: string; payment_url?: string; simplified_transfer_url?: string; app_url?: string; message?: string }>('POST', '/payments', {
    subject: c.asunto.trim(),
    amount: c.monto,
    currency: 'CLP',
    transaction_id: c.orden,
    ...(c.volverA ? { return_url: c.volverA } : {}),
    ...(c.cancelarA ? { cancel_url: c.cancelarA } : {}),
    ...(c.avisarA ? { notify_url: c.avisarA, notify_api_version: '3.0' } : {}),
    ...(c.vence ? { expires_date: c.vence } : {}),
    ...(c.correo ? { payer_email: c.correo } : {}),
  }, env)
  if (!r.payment_id || !r.payment_url) throw new Error(`Khipu: la respuesta no trajo la dirección de pago${r.message ? ` (${r.message})` : ''}.`)
  return { id: r.payment_id, irA: r.payment_url, transferenciaSimplificada: r.simplified_transfer_url ?? '', app: r.app_url ?? '' }
}

export interface EstadoCobro {
  pagado: boolean
  /** pending (no ha pagado) · verifying (verificando) · done (pagado) */
  estado: string
  detalle: string
  monto: number
  orden: string
  banco?: string
  /** Una por cobro (el payment_id de Khipu): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
const idValido = (id: string) => {
  if (!/^[A-Za-z0-9]{12}$/.test(id ?? '')) throw new Error('Khipu: el id del cobro son 12 letras y números.')
  return id
}

/** Cómo va un cobro (sirve si no llegó el aviso). */
export async function estadoCobro(id: string, env: Env = process.env): Promise<EstadoCobro> {
  const j = await llamar<{ status?: string; status_detail: string; amount: string | number; transaction_id: string; bank?: string; message?: string }>('GET', `/payments/${idValido(id)}`, undefined, env)
  if (!j.status) throw new Error(`Khipu: la respuesta no trajo el estado del cobro${j.message ? ` (${j.message})` : ''}.`)
  return { pagado: j.status === 'done', estado: j.status, detalle: j.status_detail, monto: Number(j.amount), orden: j.transaction_id, banco: j.bank || undefined, clave: `khipu:${id}` }
}

/** Borra un cobro que nadie ha pagado todavía (solo si está «pending»). */
export async function borrarCobro(id: string, env: Env = process.env): Promise<void> {
  await llamar('DELETE', `/payments/${idValido(id)}`, undefined, env)
}

export interface Aviso {
  id: string
  orden: string
  monto: number
  moneda: string
  asunto: string
  banco?: string
  pagador?: string
  fecha?: string
  /** La misma que da estadoCobro para este cobro (sale del aviso firmado): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/**
 * Revisa la firma del aviso de Khipu y devuelve los datos del pago. Lanza error si la firma no calza, si falta, o si el
 * aviso tiene más de `toleranciaMs` (5 minutos por defecto). `cuerpo` = el texto crudo tal cual llegó.
 */
export function leerAviso(cuerpo: string, cabecera: string | string[] | undefined, o: { toleranciaMs?: number; ahora?: number } = {}, env: Env = process.env): Aviso {
  const secreto = env.KHIPU_SECRETO?.trim()
  if (!secreto) throw new Error('Khipu: falta KHIPU_SECRETO en .env para revisar los avisos (el secreto de tu cuenta de cobro, en khipu.com, Opciones de la cuenta).')
  if (typeof cuerpo !== 'string' || !cuerpo) throw new Error('Khipu: el aviso llegó vacío (pásale el cuerpo crudo, sin JSON.parse).')
  const h = Array.isArray(cabecera) ? cabecera[0] : cabecera
  const partes = Object.fromEntries((h ?? '').split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()] }))
  const t = partes.t ?? ''
  const s = partes.s ?? ''
  if (!/^\d{10,16}$/.test(t) || !s) throw new Error('Khipu: el aviso no trae la cabecera x-khipu-signature (t=…,s=…). No lo aceptes.')
  const esperada = createHmac('sha256', secreto).update(`${t}.${cuerpo}`).digest()
  const recibida = Buffer.from(s, 'base64')
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) throw new Error('Khipu: la firma del aviso no calza. No lo aceptes.')
  const tolerancia = o.toleranciaMs ?? 5 * 60_000
  if (Math.abs((o.ahora ?? Date.now()) - Number(t)) > tolerancia) throw new Error('Khipu: el aviso es demasiado viejo (o el reloj está corrido). No lo aceptes.')
  let j: { payment_id?: string; transaction_id?: string; amount?: string | number; currency?: string; subject?: string; bank?: string; payer_email?: string; conciliation_date?: string }
  try {
    j = JSON.parse(cuerpo)
  } catch {
    throw new Error('Khipu: el aviso no es JSON.')
  }
  if (!j.payment_id) throw new Error('Khipu: el aviso no trae payment_id.')
  return { id: j.payment_id, orden: String(j.transaction_id ?? ''), monto: Number(j.amount), moneda: String(j.currency ?? ''), asunto: String(j.subject ?? ''), banco: j.bank, pagador: j.payer_email, fecha: j.conciliation_date, clave: `khipu:${j.payment_id}` }
}

/**
 * Khipu puede avisar más de una vez, y la persona vuelve a `volverA`. primeraVez(clave) dice true solo la
 * primera. Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la
 * clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
