/**
 * Cobros con Fintoc (Chile y México): la persona paga por transferencia desde su banco (o con tarjeta) en la página de
 * pago de Fintoc. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la llave secreta nunca
 * debe llegar al navegador.
 * Documentación: https://docs.fintoc.com/guides/payments/accept-a-payment/index.md ·
 * https://docs.fintoc.com/guides/resources/webhooks-walkthrough/webhooks-validating.md
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ orden: 'pedido-12', monto: 15990, volverA: 'https://tu.app/gracias', cancelarA: 'https://tu.app/carrito' })
 *      → guarda p.id junto a tu pedido y manda a la persona a p.irA (la página de pago de Fintoc).
 *   2. Fintoc avisa a tu webhook (POST) con el cuerpo CRUDO y la cabecera Fintoc-Signature:
 *        const a = verificarAviso(cuerpoCrudo, req.headers['fintoc-signature'])   // si la firma no calza, lanza error
 *        if (a.idSesion) { const r = await consultarPago(a.idSesion, { orden: 'pedido-12', monto: 15990 }); if (r.pagado && primeraVez(r.clave)) entregar() }
 *      Responde 200 rápido. Al volver la persona a `volverA` también puedes llamar consultarPago(p.id, …) con el mismo if:
 *      r.clave es una por sesión de pago (sale de Fintoc), así la vuelta y el aviso del mismo pago no entregan dos veces.
 *      Nunca des por pagado algo solo porque la persona volvió.
 *
 * Montos: enteros en la unidad más chica. CLP no tiene decimales (15990 = $15.990); MXN va en centavos (15990 = $159,90).
 * Claves en .env (dashboard.fintoc.com → Credenciales): FINTOC_SECRET_KEY (la de prueba empieza con sk_test_),
 * FINTOC_AMBIENTE («sandbox» o «produccion»; obligatoria: Fintoc no publica cómo empiezan las llaves de producción, así
 * que el ambiente no se adivina) y FINTOC_WEBHOOK_SECRET (el secreto que entrega Fintoc al registrar tu webhook).
 * Pruebas gratis en modo test (sandbox): no mueve dinero. Banco de prueba en Chile: RUT 41614850-3, clave jonsnow
 * (docs.fintoc.com, «Test your integration», revisado 2026-12-21). Fintoc cobra comisión por pago según contrato.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.fintoc.com'
const DONDE = 'dashboard.fintoc.com → Credenciales'
const MONEDAS = ['CLP', 'MXN'] as const
type Moneda = (typeof MONEDAS)[number]

export interface ConfigFintoc { llave: string; url: string; produccion: boolean }
export function configFintoc(env: Env = process.env): ConfigFintoc {
  const ambiente = env.FINTOC_AMBIENTE?.trim() ?? ''
  // sin ambiente explícito no se sabe si la llave cobra de verdad: mejor un error que dar por pagado algo de prueba
  if (ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('Fintoc: falta FINTOC_AMBIENTE en .env, o está mal escrito. Va «sandbox» (pruebas, llave sk_test_…) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const llave = env.FINTOC_SECRET_KEY?.trim()
  if (!llave) throw new Error(`Fintoc: falta FINTOC_SECRET_KEY en .env (se saca en ${DONDE}; la de prueba empieza con sk_test_).`)
  if (produccion && llave.startsWith('sk_test_')) throw new Error('Fintoc: FINTOC_AMBIENTE dice produccion pero FINTOC_SECRET_KEY es de prueba (sk_test_…). Pon la llave secreta de modo live.')
  if (!produccion && !llave.startsWith('sk_test_')) throw new Error('Fintoc: FINTOC_AMBIENTE dice sandbox pero FINTOC_SECRET_KEY no es de prueba (las de prueba empiezan con sk_test_). Si quieres cobrar de verdad, pon FINTOC_AMBIENTE=produccion.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.FINTOC_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { llave, url, produccion }
}

interface ErrorFintoc { error?: { type?: string; code?: string; message?: string; param?: string } }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, llaveIdem?: string): Promise<T> {
  const c = configFintoc(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: c.llave, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }), ...(llaveIdem ? { 'idempotency-key': llaveIdem } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorFintoc) | null
  if (r.status === 429) throw new Error('Fintoc: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  const e = j?.error
  if (r.status === 401 || e?.type === 'authentication_error' || e?.code === 'invalid_api_key') throw new Error(`Fintoc no aceptó FINTOC_SECRET_KEY: revisa que esté completa y que sea del ambiente de FINTOC_AMBIENTE (${DONDE}).`)
  if (r.status === 404 || e?.code === 'missing_resource') throw new Error('Fintoc: no encontró eso (404). Revisa el id; algo creado en modo test no se ve en modo live ni al revés.')
  if (e?.code === 'invalid_idempotent_request') throw new Error('Fintoc: ya creaste un pago para esta orden con otros datos (monto, moneda o direcciones). Usa otra `llave` si de verdad es un pago nuevo.')
  if (!r.ok || !j || e) throw new Error(`Fintoc respondió con un problema (${r.status}): ${e?.message?.slice(0, 300) ?? e?.code ?? 'respuesta inesperada'}`)
  return j
}

const ORDEN = /^[A-Za-z0-9_.:-]{1,64}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u) && u.length <= 1000
const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const moneda = (m: unknown): Moneda => {
  const x = m === undefined ? 'CLP' : m
  if (!MONEDAS.includes(x as Moneda)) throw new Error('Fintoc: la moneda va «CLP» o «MXN».')
  return x as Moneda
}
const montoValido = (m: unknown) => {
  if (!Number.isSafeInteger(m) || (m as number) <= 0 || (m as number) > 2_147_483_647) throw new Error('Fintoc: el monto va entero y mayor que cero, en la unidad más chica (CLP sin decimales: 15990 = $15.990; MXN en centavos).')
  return m as number
}
const modoEsperado = (produccion: boolean) => (produccion ? 'live' : 'test')

export interface NuevoPago {
  /** Tu número de pedido. Va en metadata.orden y vuelve en la sesión. */
  orden: string
  /** Entero, en la unidad más chica de la moneda. */
  monto: number
  /** CLP (por defecto) o MXN. */
  moneda?: Moneda
  /** A dónde vuelve la persona si paga. No sirve para dar por pagado. */
  volverA: string
  /** A dónde vuelve si cancela. */
  cancelarA: string
  /** Correo de quien paga: Fintoc le manda el comprobante. */
  correo?: string
  /** Hasta cuándo se puede pagar (al menos 10 minutos más). Sin esto, 24 horas. */
  venceEn?: Date
  /** Llave para reintentar sin crear dos pagos. Por defecto sale de la orden, el monto y la moneda. */
  llave?: string
}
/** Crea la sesión de pago (Checkout Session). Guarda `id` con tu pedido y manda a la persona a `irA`. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ id: string; irA: string; pruebas: boolean }> {
  if (typeof p.orden !== 'string' || !ORDEN.test(p.orden)) throw new Error('Fintoc: la orden va sin espacios (letras, números, guiones), de 1 a 64 caracteres.')
  const monto = montoValido(p.monto)
  const mon = moneda(p.moneda)
  if (!URL_OK(p.volverA) || !URL_OK(p.cancelarA)) throw new Error('Fintoc: volverA y cancelarA tienen que ser direcciones http(s) completas.')
  if (p.correo !== undefined && (!CORREO.test(p.correo) || p.correo.length > 254)) throw new Error('Fintoc: revisa el correo.')
  if (p.venceEn !== undefined && (!(p.venceEn instanceof Date) || Number.isNaN(p.venceEn.getTime()) || p.venceEn.getTime() < Date.now() + 10 * 60_000)) throw new Error('Fintoc: venceEn tiene que ser una fecha al menos 10 minutos en el futuro.')
  const llave = p.llave ?? `puzel-${p.orden}-${monto}${mon}`
  if (!/^[\x21-\x7e]{1,255}$/.test(llave)) throw new Error('Fintoc: la llave va sin espacios, hasta 255 caracteres.')
  const { produccion } = configFintoc(env)
  const s = await llamar<{ id?: string; redirect_url?: string; mode?: string }>('POST', '/v2/checkout_sessions', {
    amount: monto,
    currency: mon,
    success_url: p.volverA,
    cancel_url: p.cancelarA,
    metadata: { orden: p.orden },
    ...(p.correo ? { customer_email: p.correo } : {}),
    ...(p.venceEn ? { expires_at: p.venceEn.toISOString() } : {}),
  }, env, llave)
  if (!s.id || !/^cs_[A-Za-z0-9]{6,64}$/.test(s.id)) throw new Error('Fintoc no devolvió el id de la sesión de pago.')
  // la persona solo se manda a una página de Fintoc (nada de redirigir a otro sitio)
  if (typeof s.redirect_url !== 'string' || !/^https:\/\/([a-z0-9-]+\.)*fintoc\.com\/\S*$/.test(s.redirect_url)) throw new Error('Fintoc no devolvió una página de pago de Fintoc.')
  if (s.mode !== modoEsperado(produccion)) throw new Error(`Fintoc: la sesión se creó en modo «${String(s.mode)}», no en el de FINTOC_AMBIENTE. Revisa la llave.`)
  return { id: s.id, irA: s.redirect_url, pruebas: !produccion }
}

export interface ResultadoPago {
  /** true solo si la sesión terminó (finished) y su pago quedó succeeded. */
  pagado: boolean
  /** Estado del pago: created · in_progress · requires_action · pending · succeeded · failed · rejected · expired (o el de la sesión si aún no hay pago). */
  estado: string
  /** Estado de la sesión: created · in_progress · finished · expired */
  sesion: string
  id: string
  idPago?: string
  orden?: string
  monto: number
  moneda: string
  /** bank_transfer, card… */
  medio?: string
  /** true = modo test: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por sesión de pago (sale de lo que respondió Fintoc): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza (otra orden, monto o moneda), es un error y no hay que entregar. */
export interface Esperado { orden?: string; monto?: number; moneda?: Moneda }
/** Pregunta a Fintoc cómo va la sesión de pago (con tu llave secreta, desde el servidor). Pasa `esperado` con tu pedido. */
export async function consultarPago(idSesion: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  if (typeof idSesion !== 'string' || !/^cs_[A-Za-z0-9]{6,64}$/.test(idSesion)) throw new Error('Fintoc: el id de la sesión no tiene el formato esperado (cs_…).')
  const { produccion } = configFintoc(env)
  const s = await llamar<{ id: string; status: string; amount: number; currency: string; mode?: string; metadata?: Record<string, unknown> | null; payment_resource?: { payment_intent?: { id?: string; status?: string; amount?: number; currency?: string; payment_type?: string; mode?: string } | null } | null }>('GET', `/v2/checkout_sessions/${idSesion}`, undefined, env)
  if (s.mode !== modoEsperado(produccion)) throw new Error(`Fintoc: la sesión es del modo «${String(s.mode)}», no del de FINTOC_AMBIENTE. No la marques pagada.`)
  const pi = s.payment_resource?.payment_intent ?? undefined
  const orden = typeof s.metadata?.orden === 'string' ? s.metadata.orden : undefined
  const r: ResultadoPago = {
    pagado: s.status === 'finished' && pi?.status === 'succeeded',
    estado: pi?.status ?? s.status,
    sesion: s.status,
    id: s.id,
    idPago: pi?.id,
    orden,
    monto: Number(s.amount),
    moneda: s.currency,
    medio: pi?.payment_type,
    pruebas: !produccion,
    clave: `fintoc:${s.id}`,
  }
  if (r.id !== idSesion) throw new Error('Fintoc devolvió otra sesión. No la marques pagada.')
  // el pago dentro de la sesión tiene que ser por lo mismo que la sesión
  if (pi && ((pi.amount !== undefined && Number(pi.amount) !== r.monto) || (pi.currency !== undefined && pi.currency !== r.moneda))) throw new Error('Fintoc: el pago no calza con la sesión (monto o moneda). No lo marques pagado.')
  if (esperado.orden !== undefined && orden !== esperado.orden) throw new Error(`Fintoc: el pago es de otra orden (${orden ?? 'sin orden'}), no de ${esperado.orden}. No lo marques pagado.`)
  if (esperado.monto !== undefined && (r.monto !== esperado.monto || r.moneda !== (esperado.moneda ?? 'CLP'))) throw new Error(`Fintoc: el monto (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto} ${esperado.moneda ?? 'CLP'}). No lo marques pagado.`)
  return r
}

export interface Aviso {
  /** p. ej. checkout_session.finished, payment_intent.succeeded, payment_intent.failed, checkout_session.expired */
  tipo: string
  /** id del evento (evt_…): sirve para no procesar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPago. */
  clave: string
  /** Si el aviso trae una sesión de pago (cs_…): confírmala con consultarPago. */
  idSesion?: string
  /** test o live */
  modo: string
  pruebas: boolean
  datos: Record<string, unknown>
}
/** Cuánto puede tener de antigüedad un aviso (Fintoc recomienda 5 minutos), para que no se reenvíe uno viejo. */
const TOLERANCIA_S = 300
/**
 * Revisa que el aviso venga de Fintoc: la cabecera Fintoc-Signature trae t=<segundos>,v1=<firma>; la firma es
 * HMAC-SHA256 (hexadecimal) de «t.cuerpoCrudo» con FINTOC_WEBHOOK_SECRET, comparada en tiempo constante. Rechaza avisos
 * de más de 5 minutos y los de otro modo (test/live). `crudo` es el cuerpo tal cual llegó. Si algo falla, lanza error:
 * responde 400 y no hagas nada.
 */
export function verificarAviso(crudo: string | Uint8Array, cabecera: string | string[] | null | undefined, env: Env = process.env, ahora = Date.now()): Aviso {
  const secreto = env.FINTOC_WEBHOOK_SECRET?.trim()
  if (!secreto) throw new Error('Fintoc: falta FINTOC_WEBHOOK_SECRET en .env (lo entrega Fintoc una sola vez, al registrar tu webhook en el dashboard).')
  const { produccion } = configFintoc(env)
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('Fintoc: el aviso viene vacío o es demasiado grande.')
  const h = String((Array.isArray(cabecera) ? cabecera[0] : cabecera) ?? '')
  let t = ''
  const firmas: string[] = []
  for (const parte of h.split(',')) {
    const i = parte.indexOf('=')
    const k = parte.slice(0, i).trim()
    const v = parte.slice(i + 1).trim()
    if (k === 't') t = v
    else if (k === 'v1') firmas.push(v)
  }
  if (!/^\d{9,11}$/.test(t) || !firmas.length) throw new Error('Fintoc: el aviso no trae la cabecera Fintoc-Signature (t=…,v1=…).')
  const esperada = createHmac('sha256', secreto).update(`${t}.${texto}`).digest()
  const calza = firmas.some((f) => /^[a-f0-9]{64}$/i.test(f) && timingSafeEqual(Buffer.from(f, 'hex'), esperada))
  if (!calza) throw new Error('Fintoc: la firma del aviso no calza (revisa FINTOC_WEBHOOK_SECRET y que uses el cuerpo crudo).')
  if (Math.abs(ahora / 1000 - Number(t)) > TOLERANCIA_S) throw new Error('Fintoc: el aviso es muy antiguo (más de 5 minutos). Se ignora.')
  let e: { id?: unknown; object?: unknown; type?: unknown; mode?: unknown; data?: unknown }
  try {
    e = JSON.parse(texto)
  } catch {
    throw new Error('Fintoc: el aviso no es JSON.')
  }
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !/^evt_[A-Za-z0-9]{4,64}$/.test(e.id) || typeof e.type !== 'string' || !e.data || typeof e.data !== 'object') throw new Error('Fintoc: el aviso no tiene la forma esperada.')
  // un aviso de modo test no vale en tu tienda de verdad (ni al revés)
  if (e.mode !== modoEsperado(produccion)) throw new Error(`Fintoc: el aviso es del modo «${String(e.mode)}», no del de FINTOC_AMBIENTE. Se ignora.`)
  const datos = e.data as Record<string, unknown>
  const idSesion = datos.object === 'checkout_session' && typeof datos.id === 'string' && /^cs_[A-Za-z0-9]{6,64}$/.test(datos.id) ? datos.id : undefined
  return { tipo: e.type, clave: e.id, idSesion, modo: e.mode as string, pruebas: !produccion, datos }
}

/**
 * Fintoc puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
