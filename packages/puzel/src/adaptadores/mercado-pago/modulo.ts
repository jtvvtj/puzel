/**
 * Cobros con Mercado Pago, Checkout Pro (preferencias de pago). Lo agregó Puzel desde la Tienda de conexiones.
 * Documentación: https://www.mercadopago.cl/developers/es/docs/checkout-pro-preferences/overview · Va en el servidor de
 * tu app: el Access Token nunca debe llegar al navegador.
 *
 * Cómo es un cobro:
 *   1. const p = await crearPreferencia({ items: [{ titulo: 'Polera', cantidad: 1, precio: 15990, moneda: 'CLP' }],
 *        referencia: 'pedido-12', llave: 'pedido-12', volverA: { exito: 'https://tu.app/pago?ok' }, avisarA: 'https://tu.app/api/mp/aviso' })
 *      → manda a la persona a p.irA (la página de pago de Mercado Pago).
 *   2. Mercado Pago avisa a `avisarA` (POST). Ahí: const a = leerAviso(query, cabeceras) (revisa la firma x-signature)
 *      y, si a.tipo === 'payment', pregúntale a Mercado Pago pasando lo que esperas de tu pedido:
 *        const pago = await obtenerPago(a.id, { referencia: 'pedido-12', monto: 15990, moneda: 'CLP' })
 *      El aviso solo despierta: lo que vale es lo que responde Mercado Pago. Si la referencia, el monto o la moneda no
 *      calzan con `esperado`, obtenerPago lanza un error (no entregues). Después:
 *        if (pago.aprobado && primeraVez(pago.clave)) entregar()
 *      Responde 200 rápido. El mismo aviso puede llegar dos veces, y a volverA la persona vuelve con ?payment_id=…: si
 *      ahí también llamas obtenerPago, usa el mismo if. pago.clave es una por pago (sale de Mercado Pago), así la
 *      vuelta y el aviso del mismo pago no entregan dos veces.
 *
 * Pruebas sin cobrar: usa las credenciales de PRUEBA de tu app (Tus integraciones → tu app → Credenciales → Prueba) con
 * las tarjetas de prueba (https://www.mercadopago.cl/developers/es/docs/your-integrations/test/cards). Si necesitas otra
 * cuenta (comprador/vendedor) hay hasta 15 cuentas de prueba del mismo país con saldo ficticio
 * (https://www.mercadopago.cl/developers/es/docs/your-integrations/test/accounts). Revisado 2026-12-21.
 * Mientras MP_AMBIENTE no diga «produccion», irA apunta a la página de pago de prueba (sandbox_init_point) si viene.
 *
 * Claves en .env: MP_ACCESS_TOKEN (obligatoria; la de prueba o la de producción de tu app), MP_WEBHOOK_SECRETO (la
 * «clave secreta» de Webhooks de tu app, para revisar la firma de los avisos), MP_WEBHOOK_SECRETO_ANTERIOR (opcional,
 * mientras la cambias) y MP_AMBIENTE=produccion solo cuando cobres de verdad.
 * Costo: usar la API no cobra; Mercado Pago cobra una comisión por cada venta aprobada (https://www.mercadopago.cl/ayuda/33403).
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.mercadopago.com'

/** Token, dirección y ambiente que se usan (MP_URL solo sirve en este computador y nunca en producción). */
export function configMp(env: Env = process.env) {
  const produccion = env.MP_AMBIENTE?.trim() === 'produccion'
  const token = env.MP_ACCESS_TOKEN?.trim()
  if (!token) throw new Error('Mercado Pago: falta MP_ACCESS_TOKEN en .env (se saca en Tus integraciones → tu app → Credenciales).')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.MP_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { token, url, produccion }
}

interface ErrorMp { message?: string; error?: string; status?: number }
async function llamar<T>(metodo: string, ruta: string, cuerpo: unknown, env: Env, llave?: string): Promise<T> {
  const c = configMp(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json', ...(llave ? { 'x-idempotency-key': llave } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorMp) | null
  // Mercado Pago responde los errores como { message, error, status, cause }
  const estado = typeof j?.status === 'number' && typeof j?.error === 'string' ? j.status : r.status
  if (estado === 401) throw new Error('Mercado Pago no reconoce MP_ACCESS_TOKEN: revisa que esté completo y que sea de esta app.')
  if (estado === 429) throw new Error('Mercado Pago: demasiadas llamadas seguidas (429). Espera unos segundos y vuelve a intentar con la misma llave.')
  if (estado === 404) throw new Error('Mercado Pago: no encontró eso (404). Revisa el número; un pago de prueba no se ve con la clave de producción ni al revés.')
  if (!r.ok || !j || estado >= 400) throw new Error(`Mercado Pago respondió con un problema (${estado}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}

export interface Item { titulo: string; cantidad: number; precio: number; moneda?: string; id?: string }
export interface NuevaPreferencia {
  items: Item[]
  /** Tu número de pedido: vuelve en el pago como external_reference. */
  referencia: string
  /** Misma llave = misma preferencia si se reintenta (cabecera X-Idempotency-Key). Usa el número de pedido. */
  llave: string
  volverA?: { exito?: string; fallo?: string; pendiente?: string }
  /** Dirección https de tu servidor donde llegan los avisos (notification_url). */
  avisarA?: string
  /** Vence a esta hora (fecha ISO): después ya no se puede pagar. */
  venceEn?: string
}
const HTTPS = /^https:\/\/[^\s]+$/
const LLAVE = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/

/** Crea la preferencia de pago. `irA` es la página de Mercado Pago a la que mandas a la persona. */
export async function crearPreferencia(p: NuevaPreferencia, env: Env = process.env): Promise<{ id: string; irA: string }> {
  if (!p.items?.length || p.items.length > 100) throw new Error('Mercado Pago: la preferencia necesita entre 1 y 100 productos.')
  for (const it of p.items) {
    if (!it.titulo?.trim() || it.titulo.length > 256) throw new Error('Mercado Pago: cada producto necesita un título de 256 caracteres como máximo.')
    if (!Number.isInteger(it.cantidad) || it.cantidad < 1) throw new Error('Mercado Pago: la cantidad va entera y mayor que cero.')
    if (!Number.isFinite(it.precio) || it.precio <= 0 || Math.round(it.precio * 100) !== it.precio * 100) throw new Error('Mercado Pago: el precio va mayor que cero y con 2 decimales como máximo.')
    if (it.moneda !== undefined && !/^[A-Z]{3}$/.test(it.moneda)) throw new Error('Mercado Pago: la moneda va en 3 letras mayúsculas (CLP, ARS, MXN…).')
  }
  if (!p.referencia?.trim() || p.referencia.length > 256) throw new Error('Mercado Pago: la referencia (tu número de pedido) es obligatoria y de 256 caracteres como máximo.')
  // la doc. no acepta llaves con prefijo y guion bajo («payment_…»): solo letras, números y guiones
  if (!LLAVE.test(p.llave ?? '')) throw new Error('Mercado Pago: la llave va con letras, números y guiones (máximo 64), sin guion bajo.')
  const vuelta = Object.entries(p.volverA ?? {}).filter(([, u]) => u)
  if (vuelta.some(([, u]) => !HTTPS.test(u!))) throw new Error('Mercado Pago: las direcciones de vuelta tienen que ser https (no sirven localhost ni 127.0.0.1).')
  if (p.avisarA && !HTTPS.test(p.avisarA)) throw new Error('Mercado Pago: la dirección de avisos tiene que ser https y pública.')
  const back = Object.fromEntries(vuelta.map(([k, u]) => [{ exito: 'success', fallo: 'failure', pendiente: 'pending' }[k] ?? k, u]))
  const r = await llamar<{ id: string; init_point: string; sandbox_init_point?: string | null }>(
    'POST',
    '/checkout/preferences',
    {
      items: p.items.map((it) => ({ ...(it.id ? { id: it.id } : {}), title: it.titulo.trim(), quantity: it.cantidad, unit_price: it.precio, ...(it.moneda ? { currency_id: it.moneda } : {}) })),
      external_reference: p.referencia,
      ...(vuelta.length ? { back_urls: back, ...(back.success ? { auto_return: 'approved' } : {}) } : {}),
      ...(p.avisarA ? { notification_url: p.avisarA } : {}),
      ...(p.venceEn ? { expires: true, expiration_date_to: p.venceEn } : {}),
    },
    env,
    p.llave,
  )
  const c = configMp(env)
  return { id: r.id, irA: !c.produccion && r.sandbox_init_point ? r.sandbox_init_point : r.init_point }
}

export interface Pago {
  id: string
  /** approved, pending, in_process, rejected, refunded, cancelled, charged_back… */
  estado: string
  detalle?: string
  aprobado: boolean
  monto: number
  moneda: string
  referencia?: string
  pruebas: boolean
  /** Una por pago (sale de lo que respondió Mercado Pago): úsala con primeraVez (o guárdala con restricción única) para no entregar dos veces. */
  clave: string
}
/** Lo que esperas de tu pedido. `monto` va en la misma unidad que el precio (15990 CLP, 10.5 ARS). */
export interface Esperado { referencia?: string; monto?: number; moneda?: string }
/**
 * Pregunta a Mercado Pago cómo está un pago. Es lo único que vale para dar un pedido por pagado. Pasa `esperado` con
 * tu pedido: si la referencia, el monto o la moneda no calzan, lanza un error y no debes entregar.
 */
export async function obtenerPago(id: string | number, esperado: Esperado = {}, env: Env = process.env): Promise<Pago> {
  const s = String(id)
  if (!/^\d{1,20}$/.test(s)) throw new Error('Mercado Pago: el número de pago va solo con dígitos.')
  const j = await llamar<{ id: number | string; status: string; status_detail?: string; transaction_amount: number; currency_id: string; external_reference?: string | null; live_mode?: boolean }>('GET', `/v1/payments/${s}`, undefined, env)
  const r: Pago = {
    id: String(j.id),
    estado: j.status,
    detalle: j.status_detail,
    aprobado: j.status === 'approved',
    monto: j.transaction_amount,
    moneda: j.currency_id,
    referencia: j.external_reference ?? undefined,
    pruebas: j.live_mode === false,
    clave: `mp:${j.id}`,
  }
  const centavos = (n: number) => Math.round(n * 100)
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`Mercado Pago: el pago es de otro pedido (${r.referencia ?? 'sin referencia'}), no de ${esperado.referencia}. No lo marques pagado.`)
  if (esperado.monto !== undefined && (!Number.isFinite(r.monto) || centavos(r.monto) !== centavos(esperado.monto))) throw new Error(`Mercado Pago: el monto pagado (${r.monto}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  if (esperado.moneda !== undefined && r.moneda !== esperado.moneda.toUpperCase()) throw new Error(`Mercado Pago: el pago es en ${r.moneda}, no en ${esperado.moneda}. No lo marques pagado.`)
  return r
}

/**
 * Revisa la firma de un aviso (Webhooks): x-signature trae «ts=…,v1=…»; v1 es el HMAC-SHA256, con tu clave secreta de
 * Webhooks, de «id:<data.id>;request-id:<x-request-id>;ts:<ts>;». data.id sale de la dirección (query), y va en
 * minúsculas si trae letras. Compara en tiempo constante. Acepta también MP_WEBHOOK_SECRETO_ANTERIOR.
 */
export function firmaValida(a: { firma?: string | null; solicitud?: string | null; dataId?: string | null }, env: Env = process.env): boolean {
  const secretos = [env.MP_WEBHOOK_SECRETO, env.MP_WEBHOOK_SECRETO_ANTERIOR].map((x) => x?.trim() ?? '').filter(Boolean)
  if (!secretos.length) throw new Error('Mercado Pago: falta MP_WEBHOOK_SECRETO en .env (Tus integraciones → tu app → Webhooks → clave secreta).')
  const partes = new Map((a.firma ?? '').split(',').map((x) => x.trim().split('=', 2) as [string, string]))
  const ts = partes.get('ts') ?? ''
  const v1 = Buffer.from(/^[0-9a-f]{64}$/i.test(partes.get('v1') ?? '') ? partes.get('v1')! : '', 'hex')
  const dataId = a.dataId ?? ''
  if (!/^\d{1,20}$/.test(ts) || v1.length !== 32 || !/^[A-Za-z0-9_-]{1,64}$/.test(dataId)) return false
  const texto = `id:${dataId.toLowerCase()};${a.solicitud ? `request-id:${a.solicitud};` : ''}ts:${ts};`
  let ok = false
  for (const s of secretos) ok = timingSafeEqual(createHmac('sha256', s).update(texto).digest(), v1) || ok
  return ok
}

export interface Aviso { tipo: string; id: string }
type Datos = URLSearchParams | Record<string, string | string[] | undefined>
const leer = (p: Datos, k: string) => {
  const v = p instanceof URLSearchParams ? p.get(k) : p[k] ?? p[k.toLowerCase()]
  return (Array.isArray(v) ? v[0] : v) ?? undefined
}
/**
 * Lee un aviso de Mercado Pago a tu ruta de avisos: `query` = la dirección (type, data.id) y `cabeceras` (x-signature,
 * x-request-id). Lanza un error si la firma no calza: responde 401 y no hagas nada. Si calza, responde 200 y después
 * llama a obtenerPago(id) si tipo === 'payment'.
 */
export function leerAviso(query: Datos, cabeceras: Datos, env: Env = process.env): Aviso {
  const tipo = leer(query, 'type') ?? leer(query, 'topic') ?? ''
  const id = leer(query, 'data.id') ?? ''
  if (!firmaValida({ firma: leer(cabeceras, 'x-signature'), solicitud: leer(cabeceras, 'x-request-id'), dataId: id }, env)) throw new Error('Mercado Pago: la firma del aviso no calza; no lo proceses (responde 401).')
  return { tipo, id }
}

/**
 * Mercado Pago puede mandar el mismo aviso más de una vez, y la persona vuelve a volverA con el mismo pago.
 * primeraVez(clave) dice true solo la primera. Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la
 * clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
