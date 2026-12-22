/**
 * Cobros con Wompi (Colombia: tarjeta, PSE, Nequi, Bancolombia…). Lo agregó Puzel desde la Tienda de conexiones.
 * Va en el servidor de tu app: la llave privada y los secretos nunca deben llegar al navegador.
 * Documentación: https://docs.wompi.co/docs/colombia/widget-checkout-web/ · https://docs.wompi.co/docs/colombia/eventos/
 *
 * Cómo es un cobro:
 *   1. const p = crearPago({ referencia: 'pedido-12', monto: 2490000, volverA: 'https://tu.app/gracias' })
 *      → manda a la persona a p.irA (la página de pago de Wompi, firmada con tu secreto de integridad: nadie puede
 *      cambiarle el monto). O crea un link para compartir: await crearLinkDePago({ nombre, descripcion, monto }).
 *   2. Wompi avisa a la URL de eventos de tu cuenta (POST). Ahí, con el cuerpo CRUDO:
 *        const e = verificarEvento(cuerpoCrudo, req.headers['x-event-checksum'])   // si el checksum no calza, lanza error
 *        const t = await consultarTransaccion(e.transaccion.id, { referencia: 'pedido-12', monto: 2490000 })
 *        if (t.aprobado && primeraVez(t.clave)) entregar()   // t.clave sale de Wompi: un evento repetido no entrega dos veces
 *      Responde 200; si no, Wompi reintenta (a los 30 minutos, 3 horas y 24 horas). La vuelta a `volverA` (?id=…) por sí
 *      sola no sirve para dar por pagado; si ahí también consultas la transacción, usa el mismo if con t.clave y la
 *      vuelta y el evento del mismo pago no entregan dos veces.
 *
 * Montos: enteros en centavos de peso colombiano (COP): $24.900 = 2490000.
 * Claves en .env (comercios.wompi.co → Desarrolladores): WOMPI_LLAVE_PUBLICA (pub_test_… o pub_prod_…),
 * WOMPI_LLAVE_PRIVADA (prv_…), WOMPI_SECRETO_INTEGRIDAD (test_integrity_… / prod_integrity_…), WOMPI_SECRETO_EVENTOS
 * (test_events_… / prod_events_…) y WOMPI_AMBIENTE («sandbox» o «produccion»; con llaves de producción es obligatorio).
 * Sandbox gratis (https://sandbox.wompi.co/v1): tarjeta 4242 4242 4242 4242 aprobada, 4111 1111 1111 1111 rechazada,
 * fecha futura y cualquier CVC; Nequi 3991111111 aprobado (docs.wompi.co, «Datos de prueba en Sandbox», revisado
 * 2026-12-21). Wompi cobra comisión por transacción aprobada.
 */
import { createHash, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const SANDBOX = 'https://sandbox.wompi.co'
const PRODUCCION = 'https://production.wompi.co'
const CHECKOUT = 'https://checkout.wompi.co'
const DONDE = 'comercios.wompi.co → Desarrolladores'

/** Qué llave se pide y qué prefijo tiene en cada ambiente (docs.wompi.co, «Ambientes y llaves»). */
const LLAVES = {
  WOMPI_LLAVE_PUBLICA: ['pub_test_', 'pub_prod_'],
  WOMPI_LLAVE_PRIVADA: ['prv_test_', 'prv_prod_'],
  WOMPI_SECRETO_INTEGRIDAD: ['test_integrity_', 'prod_integrity_'],
  WOMPI_SECRETO_EVENTOS: ['test_events_', 'prod_events_'],
} as const
type NombreLlave = keyof typeof LLAVES

export interface ConfigWompi { url: string; produccion: boolean }
/** Ambiente y dirección. Revisa que todas las llaves puestas sean del mismo ambiente. */
export function configWompi(env: Env = process.env): ConfigWompi {
  const ambiente = env.WOMPI_AMBIENTE?.trim() ?? ''
  if (ambiente && ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('Wompi: WOMPI_AMBIENTE va como «sandbox» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  for (const [nombre, [prueba, real]] of Object.entries(LLAVES)) {
    const v = env[nombre]?.trim()
    if (!v) continue
    if (v.startsWith(real) && !produccion) throw new Error(`Wompi: ${nombre} es de producción (cobra de verdad) pero falta WOMPI_AMBIENTE=produccion en .env. Para probar usa la de sandbox (${prueba}…).`)
    if (v.startsWith(prueba) && produccion) throw new Error(`Wompi: WOMPI_AMBIENTE dice produccion pero ${nombre} es de sandbox (${prueba}…). Pon la de producción (${real}…).`)
    if (!v.startsWith(prueba) && !v.startsWith(real)) throw new Error(`Wompi: ${nombre} no parece una llave de Wompi (empieza con ${prueba} o ${real}; se saca en ${DONDE}).`)
  }
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.WOMPI_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { url, produccion }
}
function llave(nombre: NombreLlave, env: Env): string {
  configWompi(env)
  const v = env[nombre]?.trim()
  if (!v) throw new Error(`Wompi: falta ${nombre} en .env (se saca en ${DONDE}).`)
  return v
}

/** Firma de integridad: SHA-256 en hexadecimal de referencia + monto en centavos + moneda (+ vencimiento) + secreto. */
export function firmaIntegridad(referencia: string, montoCentavos: number, moneda: string, venceEn: string | undefined, secreto: string): string {
  return createHash('sha256').update(`${referencia}${montoCentavos}${moneda}${venceEn ?? ''}${secreto}`).digest('hex')
}

const REFERENCIA = /^[A-Za-z0-9_.:-]{1,64}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/[^\s]+$/.test(u) && u.length <= 1000
const montoValido = (m: unknown) => {
  if (!Number.isSafeInteger(m) || (m as number) <= 0) throw new Error('Wompi: el monto va entero y en centavos de peso colombiano ($24.900 = 2490000), mayor que cero.')
  return m as number
}

export interface NuevoPago {
  /** Tu número de pedido, único por pago (vuelve en la transacción como `reference`). */
  referencia: string
  /** En centavos de COP, entero. */
  monto: number
  /** A dónde vuelve la persona al terminar (Wompi agrega ?id=<transacción>). No sirve para dar por pagado. */
  volverA?: string
  /** Hasta cuándo se puede pagar (fecha); entra en la firma. */
  venceEn?: Date
  /** Correo de quien paga, para no pedírselo de nuevo. */
  correo?: string
}
/**
 * Arma la dirección del Web Checkout de Wompi, firmada. No llama a Wompi: es la página a la que mandas a la persona.
 * La firma impide que alguien cambie el monto o la referencia en el navegador.
 */
export function crearPago(p: NuevoPago, env: Env = process.env): { irA: string; firma: string } {
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('Wompi: la referencia va sin espacios (letras, números, guiones), de 1 a 64 caracteres, y única por pago.')
  const monto = montoValido(p.monto)
  if (p.volverA !== undefined && !URL_OK(p.volverA)) throw new Error('Wompi: volverA tiene que ser una dirección http(s) completa.')
  if (p.venceEn !== undefined && (!(p.venceEn instanceof Date) || Number.isNaN(p.venceEn.getTime()) || p.venceEn.getTime() <= Date.now())) throw new Error('Wompi: venceEn tiene que ser una fecha futura.')
  if (p.correo !== undefined && (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(p.correo) || p.correo.length > 254)) throw new Error('Wompi: revisa el correo.')
  const publica = llave('WOMPI_LLAVE_PUBLICA', env)
  const secreto = llave('WOMPI_SECRETO_INTEGRIDAD', env)
  const vence = p.venceEn?.toISOString()
  const firma = firmaIntegridad(p.referencia, monto, 'COP', vence, secreto)
  const q = new URLSearchParams({ 'public-key': publica, currency: 'COP', 'amount-in-cents': String(monto), reference: p.referencia, 'signature:integrity': firma })
  if (p.volverA) q.set('redirect-url', p.volverA)
  if (vence) q.set('expiration-time', vence)
  if (p.correo) q.set('customer-data:email', p.correo)
  return { irA: `${CHECKOUT}/p/?${q}`, firma }
}

interface ErrorWompi { error?: { type?: string; reason?: string; messages?: unknown } }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const privada = llave('WOMPI_LLAVE_PRIVADA', env)
  const c = configWompi(env)
  const r = await fetch(`${c.url}/v1${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${privada}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as ({ data?: T } & ErrorWompi) | null
  if (r.status === 429) throw new Error('Wompi: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.error?.type === 'INVALID_ACCESS_TOKEN') throw new Error(`Wompi no aceptó WOMPI_LLAVE_PRIVADA: revisa que esté completa y que sea del mismo ambiente (${DONDE}).`)
  if (r.status === 404 || j?.error?.type === 'NOT_FOUND_ERROR') throw new Error('Wompi: no encontró eso (404). Revisa el id; una transacción de sandbox no se ve en producción ni al revés.')
  if (!r.ok || !j || j.error || j.data === undefined) {
    const detalle = j?.error?.reason ?? (j?.error?.messages ? JSON.stringify(j.error.messages).slice(0, 300) : (j?.error?.type ?? 'respuesta inesperada'))
    throw new Error(`Wompi respondió con un problema (${r.status}): ${detalle}`)
  }
  return j.data
}

export interface NuevoLink {
  /** Nombre del cobro, como lo verá la persona. */
  nombre: string
  descripcion: string
  /** En centavos de COP. Sin él, la persona escribe cuánto paga. */
  monto?: number
  /** true = se puede pagar una sola vez. Por defecto true. */
  unSoloUso?: boolean
  /** Pedir la dirección de envío. Por defecto false. */
  pedirEnvio?: boolean
  volverA?: string
  venceEn?: Date
  /** Tu código de producto (sku). */
  codigo?: string
}
/** Crea un link de pago para compartir (por WhatsApp, correo…). `irA` es la dirección. */
export async function crearLinkDePago(p: NuevoLink, env: Env = process.env): Promise<{ id: string; irA: string }> {
  if (!p.nombre?.trim() || p.nombre.length > 255) throw new Error('Wompi: el link necesita nombre (hasta 255 caracteres).')
  if (!p.descripcion?.trim() || p.descripcion.length > 1000) throw new Error('Wompi: el link necesita descripción (hasta 1000 caracteres).')
  if (p.monto !== undefined) montoValido(p.monto)
  if (p.volverA !== undefined && !URL_OK(p.volverA)) throw new Error('Wompi: volverA tiene que ser una dirección http(s) completa.')
  if (p.venceEn !== undefined && (!(p.venceEn instanceof Date) || Number.isNaN(p.venceEn.getTime()))) throw new Error('Wompi: venceEn tiene que ser una fecha.')
  if (p.codigo !== undefined && (!p.codigo || p.codigo.length > 64)) throw new Error('Wompi: el código de producto tiene hasta 64 caracteres.')
  const r = await llamar<{ id?: string }>('POST', '/payment_links', {
    name: p.nombre.trim(),
    description: p.descripcion.trim(),
    single_use: p.unSoloUso ?? true,
    collect_shipping: p.pedirEnvio ?? false,
    ...(p.monto !== undefined ? { currency: 'COP', amount_in_cents: p.monto } : {}),
    ...(p.volverA ? { redirect_url: p.volverA } : {}),
    ...(p.venceEn ? { expires_at: p.venceEn.toISOString() } : {}),
    ...(p.codigo ? { sku: p.codigo } : {}),
  }, env)
  if (!r.id || !/^[A-Za-z0-9_-]{1,64}$/.test(r.id)) throw new Error('Wompi no devolvió el id del link.')
  return { id: r.id, irA: `${CHECKOUT}/l/${r.id}` }
}

export interface ResultadoPago {
  /** true solo si la transacción está APPROVED. */
  aprobado: boolean
  /** PENDING · APPROVED · DECLINED · VOIDED · ERROR */
  estado: string
  id: string
  referencia: string
  /** En centavos. */
  monto: number
  moneda: string
  medio?: string
  correo?: string
  /** true = sandbox: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por transacción (sale de lo que respondió Wompi): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza (otra referencia u otro monto), es un error y no hay que entregar. */
export interface Esperado { referencia?: string; monto?: number }
const idTransaccion = (id: string) => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{5,64}$/.test(id)) throw new Error('Wompi: el id de la transacción no tiene el formato esperado.')
  return id
}
/** Pide a Wompi la transacción (con tu llave privada, desde el servidor). Pasa `esperado` con tu pedido. */
export async function consultarTransaccion(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  const t = await llamar<{ id: string; status: string; reference: string; amount_in_cents: number; currency: string; payment_method_type?: string; customer_email?: string }>('GET', `/transactions/${idTransaccion(id)}`, undefined, env)
  const r: ResultadoPago = {
    aprobado: t.status === 'APPROVED',
    estado: t.status,
    id: t.id,
    referencia: t.reference,
    monto: Number(t.amount_in_cents),
    moneda: t.currency,
    medio: t.payment_method_type,
    correo: t.customer_email,
    pruebas: !configWompi(env).produccion,
    clave: `wompi:${t.id}`,
  }
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`Wompi: el pago es de otra referencia (${r.referencia}), no de ${esperado.referencia}. No lo marques pagado.`)
  if (esperado.monto !== undefined && (r.monto !== esperado.monto || r.moneda !== 'COP')) throw new Error(`Wompi: el monto pagado (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto} COP). No lo marques pagado.`)
  return r
}

export interface Evento {
  /** p. ej. transaction.updated */
  tipo: string
  /** Solo lo que viene firmado en el checksum (lo demás del evento podría estar cambiado: confírmalo con consultarTransaccion). */
  transaccion: { id: string; estado: string; monto: number | null; referencia: string | null }
  /** id + estado: sirve para no procesar dos veces el mismo evento. Para no entregar dos veces usa la `clave` de consultarTransaccion. */
  clave: string
  /** test o prod */
  ambiente: string
  evento: Record<string, unknown>
}
/**
 * Revisa que el evento venga de Wompi: SHA-256 de los valores de signature.properties (en su orden) + timestamp +
 * WOMPI_SECRETO_EVENTOS, comparado en tiempo constante con el checksum (cabecera X-Event-Checksum o el del cuerpo).
 * `crudo` es el cuerpo tal cual llegó. Si algo falla, lanza error: responde 400 y no hagas nada.
 */
export function verificarEvento(crudo: string | Uint8Array, checksumCabecera?: string | string[] | null, env: Env = process.env): Evento {
  const secreto = llave('WOMPI_SECRETO_EVENTOS', env)
  const { produccion } = configWompi(env)
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('Wompi: el evento viene vacío o es demasiado grande.')
  let e: { event?: unknown; data?: Record<string, unknown>; environment?: unknown; signature?: { properties?: unknown; checksum?: unknown }; timestamp?: unknown }
  try {
    e = JSON.parse(texto)
  } catch {
    throw new Error('Wompi: el evento no es JSON.')
  }
  if (!e || typeof e !== 'object' || Array.isArray(e) || typeof e.event !== 'string' || !e.data || typeof e.data !== 'object') throw new Error('Wompi: el evento no tiene la forma esperada.')
  const props = e.signature?.properties
  if (!Array.isArray(props) || !props.length || props.length > 20 || !props.every((x) => typeof x === 'string' && /^[a-z_]+(\.[a-z_]+){0,4}$/i.test(x))) throw new Error('Wompi: el evento no trae signature.properties.')
  if (typeof e.timestamp !== 'number' && typeof e.timestamp !== 'string') throw new Error('Wompi: el evento no trae timestamp.')
  const valor = (ruta: string): string => {
    let v: unknown = e.data
    for (const parte of ruta.split('.')) v = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>)[parte] : undefined
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return String(v)
    throw new Error(`Wompi: el evento no trae ${ruta}, que dice estar firmado.`)
  }
  const cadena = (props as string[]).map(valor).join('') + String(e.timestamp) + secreto
  const esperada = createHash('sha256').update(cadena).digest()
  const recibida = String((Array.isArray(checksumCabecera) ? checksumCabecera[0] : checksumCabecera) || e.signature?.checksum || '')
  if (!/^[a-f0-9]{64}$/i.test(recibida) || !timingSafeEqual(Buffer.from(recibida, 'hex'), esperada)) throw new Error('Wompi: el checksum del evento no calza (revisa WOMPI_SECRETO_EVENTOS y que uses el cuerpo crudo).')
  // un evento de sandbox no vale en tu tienda de verdad (ni al revés)
  if (e.environment !== (produccion ? 'prod' : 'test')) throw new Error(`Wompi: el evento es del ambiente «${String(e.environment)}», no del tuyo. Se ignora.`)
  const firmado = new Set(props as string[])
  const t = (e.data.transaction ?? {}) as Record<string, unknown>
  if (!firmado.has('transaction.id') || !firmado.has('transaction.status') || typeof t.id !== 'string' || typeof t.status !== 'string') throw new Error('Wompi: el evento no trae firmados el id y el estado de la transacción.')
  return {
    tipo: e.event,
    transaccion: {
      id: t.id,
      estado: t.status,
      monto: firmado.has('transaction.amount_in_cents') ? Number(t.amount_in_cents) : null,
      referencia: firmado.has('transaction.reference') && typeof t.reference === 'string' ? t.reference : null,
    },
    clave: `${e.event}:${t.id}:${t.status}`,
    ambiente: String(e.environment),
    evento: e as Record<string, unknown>,
  }
}

/**
 * Wompi puede mandar el mismo evento más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
