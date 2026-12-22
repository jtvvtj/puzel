/**
 * Cobros con Transbank Webpay Plus (Chile), API REST v1.2. Lo agregó Puzel desde la Tienda de conexiones.
 * Documentación: https://www.transbankdevelopers.cl/referencia/webpay · Va en el servidor de tu app.
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ ordenCompra: 'pedido-12', sesion: 'visita-abc', monto: 15990, volverA: 'https://tu.app/api/webpay/vuelta' })
 *      → manda a la persona a p.irA (la página de pago de Transbank).
 *   2. Transbank la devuelve a `volverA` (por GET o POST). Ahí: const v = leerVuelta(parametros)
 *      v.tipo === 'confirmar' → const r = await confirmarPago(v.token, process.env, { ordenCompra, monto })
 *        if (r.aprobado && primeraVez(r.clave)) entregar()   // marca pagado el pedido r.ordenCompra, nunca el que diga la sesión
 *      Si la conexión se cortó al confirmar, estadoPago(token) con el mismo if: r.clave es una por orden de compra (sale
 *      de lo que respondió Transbank), así la vuelta repetida y la consulta del mismo pago no entregan dos veces.
 *      v.tipo === 'anulado' | 'tiempo' | 'error' → no se pagó; no confirmes.
 *   3. Devolver plata: await devolver(token, monto).
 *
 * Ojo: ordenCompra (buy_order) tiene que ser ÚNICA por pago (tu número de pedido, o pedido + intento si la persona
 * reintenta). La clave contra entregas dobles (r.clave = «webpay:<ordenCompra>») sale de ahí: si reusas una orden ya
 * pagada, el pago nuevo tendría la misma clave y primeraVez diría false (no entregarías). Por eso crearPago da error si
 * le pasas una orden que ya se confirmó aprobada en esta ejecución del servidor (lo que no cubre un reinicio: guarda
 * tus órdenes en la base de datos con restricción única).
 *
 * Sin claves en .env usa el AMBIENTE DE INTEGRACIÓN con el código de comercio y la llave públicos de prueba que publica
 * Transbank (https://www.transbankdevelopers.cl/documentacion/como_empezar): no se cobra nada. Tarjeta de prueba
 * VISA 4051 8856 0044 6623, CVV 123; si pide RUT, 11.111.111-1 y clave 123.
 * Para cobrar de verdad: WEBPAY_AMBIENTE=produccion, WEBPAY_CODIGO_COMERCIO y WEBPAY_LLAVE_SECRETA (las da Transbank
 * después de validar tu integración).
 */

/** Credenciales PÚBLICAS del ambiente de integración, publicadas por Transbank en su documentación (no cobran). */
const INTEGRACION = { codigo: '597055555532', llave: '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C', url: 'https://webpay3gint.transbank.cl' }
const PRODUCCION = 'https://webpay3g.transbank.cl'
const RUTA = '/rswebpaytransaction/api/webpay/v1.2/transactions'
type Env = Record<string, string | undefined>

export interface ConfigWebpay { codigo: string; llave: string; url: string; produccion: boolean }
export function configWebpay(env: Env = process.env): ConfigWebpay {
  const ambiente = env.WEBPAY_AMBIENTE?.trim() ?? ''
  const produccion = ambiente === 'produccion'
  const codigo = env.WEBPAY_CODIGO_COMERCIO?.trim()
  const llave = env.WEBPAY_LLAVE_SECRETA?.trim()
  // un ambiente mal escrito («producción», «production») o sin poner con tus claves de verdad dejaría la tienda en el de
  // pruebas, donde cualquiera «paga» con la tarjeta de prueba pública y el pedido saldría aprobado
  if (ambiente && !produccion && ambiente !== 'integracion') throw new Error('Webpay: WEBPAY_AMBIENTE va como «produccion» (cobrar de verdad) o «integracion» (pruebas), sin tildes.')
  if (!ambiente && codigo && llave && codigo !== INTEGRACION.codigo) throw new Error('Webpay: pusiste tu código de comercio y tu llave pero falta WEBPAY_AMBIENTE=produccion en .env (sin eso los pagos serían de prueba).')
  if (produccion && (!codigo || !llave)) throw new Error('Webpay: para cobrar de verdad faltan WEBPAY_CODIGO_COMERCIO y WEBPAY_LLAVE_SECRETA en .env.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.WEBPAY_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : INTEGRACION.url
  return { codigo: codigo || INTEGRACION.codigo, llave: llave || INTEGRACION.llave, url, produccion }
}

async function llamar<T>(metodo: string, ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configWebpay(env)
  const r = await fetch(`${c.url}${RUTA}${ruta}`, {
    method: metodo,
    headers: { 'Tbk-Api-Key-Id': c.codigo, 'Tbk-Api-Key-Secret': c.llave, 'Content-Type': 'application/json' },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error_message?: string }) | null
  if (!r.ok || !j || j.error_message) throw new Error(`Webpay respondió con un problema (${r.status}): ${j?.error_message ?? 'respuesta inesperada'}`)
  return j
}

export interface NuevoPago { ordenCompra: string; sesion: string; monto: number; volverA: string }
/** Crea la transacción. `irA` es la dirección a la que mandas a la persona (lleva el token). */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ token: string; url: string; irA: string }> {
  if (!/^[A-Za-z0-9|_=&%.,~:/?[+!@()>-]{1,26}$/.test(p.ordenCompra)) throw new Error('Webpay: la orden de compra va sin espacios y con 26 caracteres como máximo.')
  if (!p.sesion || p.sesion.length > 61) throw new Error('Webpay: el id de sesión es obligatorio y tiene 61 caracteres como máximo.')
  if (!Number.isInteger(p.monto) || p.monto <= 0) throw new Error('Webpay: el monto va en pesos chilenos, entero y mayor que cero.')
  if (!/^https?:\/\/\S+$/.test(p.volverA) || p.volverA.length > 256) throw new Error('Webpay: la dirección de vuelta tiene que ser http(s) y de 256 caracteres como máximo.')
  if (confirmadas.has(p.ordenCompra) || vistos.has(`webpay:${p.ordenCompra}`)) throw new Error(`Webpay: la orden de compra ${p.ordenCompra} ya se pagó; usa una orden nueva para cada pago (por ejemplo, pedido + número de intento).`)
  const r = await llamar<{ token: string; url: string }>('POST', '', { buy_order: p.ordenCompra, session_id: p.sesion, amount: p.monto, return_url: p.volverA }, env)
  return { ...r, irA: `${r.url}?token_ws=${encodeURIComponent(r.token)}` }
}

export interface ResultadoPago {
  aprobado: boolean
  estado: string
  monto: number
  ordenCompra: string
  sesion: string
  codigoAutorizacion?: string
  tarjeta?: string
  tipoPago?: string
  cuotas?: number
  codigoRespuesta: number
  /** true = ambiente de integración (pruebas): nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por orden de compra (sale de lo que respondió Transbank): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
const resultado = (j: { status: string; response_code: number; amount: number; buy_order: string; session_id: string; authorization_code?: string; card_detail?: { card_number?: string }; payment_type_code?: string; installments_number?: number }): ResultadoPago => ({
  aprobado: j.status === 'AUTHORIZED' && j.response_code === 0,
  estado: j.status,
  monto: j.amount,
  ordenCompra: j.buy_order,
  sesion: j.session_id,
  codigoAutorizacion: j.authorization_code,
  tarjeta: j.card_detail?.card_number,
  tipoPago: j.payment_type_code,
  cuotas: j.installments_number,
  codigoRespuesta: j.response_code,
  pruebas: false,
  clave: `webpay:${j.buy_order}`,
})
const tokenValido = (token: string) => {
  if (!/^[A-Za-z0-9]{10,100}$/.test(token)) throw new Error('Webpay: el token no tiene el formato esperado.')
  return encodeURIComponent(token)
}

/** Lo que esperabas del pedido: si lo pasas y no calza (otra orden u otro monto), es un error y no hay que darlo por pagado. */
export interface Esperado { ordenCompra?: string; monto?: number }
/** Órdenes de compra que Transbank ya respondió como aprobadas en esta ejecución (para que crearPago no las reuse). */
const confirmadas = new Set<string>()
const revisar = (r: ResultadoPago, env: Env, e: Esperado = {}) => {
  r.pruebas = !configWebpay(env).produccion
  if (r.aprobado && r.ordenCompra) {
    confirmadas.add(r.ordenCompra)
    if (confirmadas.size > 10_000) confirmadas.delete(confirmadas.values().next().value as string)
  }
  if (e.ordenCompra !== undefined && r.ordenCompra !== e.ordenCompra) throw new Error(`Webpay: el pago es de otra orden (${r.ordenCompra}), no de ${e.ordenCompra}. No lo marques pagado.`)
  if (e.monto !== undefined && r.monto !== e.monto) throw new Error(`Webpay: el monto pagado (${r.monto}) no es el del pedido (${e.monto}). No lo marques pagado.`)
  return r
}
/**
 * Confirma el pago cuando la persona vuelve (hazlo una sola vez por token, antes de 7 minutos). Marca pagado el pedido
 * de r.ordenCompra (no el que diga la sesión del navegador), o pasa `esperado` con la orden y el monto para que lo revise.
 */
export const confirmarPago = async (token: string, env: Env = process.env, esperado?: Esperado) => revisar(resultado(await llamar('PUT', `/${tokenValido(token)}`, undefined, env)), env, esperado)
/** Consulta cómo quedó un pago (sirve si se cortó la conexión al confirmar). */
export const estadoPago = async (token: string, env: Env = process.env, esperado?: Esperado) => revisar(resultado(await llamar('GET', `/${tokenValido(token)}`, undefined, env)), env, esperado)
/** Devuelve plata de un pago aprobado (total o parcial). */
export async function devolver(token: string, monto: number, env: Env = process.env): Promise<{ tipo: string; monto?: number }> {
  if (!Number.isInteger(monto) || monto <= 0) throw new Error('Webpay: el monto a devolver va entero y mayor que cero.')
  const r = await llamar<{ type: string; nullified_amount?: number }>('POST', `/${tokenValido(token)}/refunds`, { amount: monto }, env)
  return { tipo: r.type, monto: r.nullified_amount }
}

export type Vuelta = { tipo: 'confirmar'; token: string } | { tipo: 'anulado' | 'tiempo' | 'error'; ordenCompra?: string }
/**
 * Lee lo que trae la persona al volver de Transbank (query o formulario):
 * solo token_ws = pagó o lo intentó: confirmar · TBK_TOKEN = anuló en el formulario · solo TBK_ORDEN_COMPRA = se le acabó
 * el tiempo · token_ws y TBK_TOKEN juntos = error en el formulario.
 */
export function leerVuelta(p: URLSearchParams | Record<string, string | undefined>): Vuelta {
  const v = (k: string) => (p instanceof URLSearchParams ? p.get(k) ?? undefined : p[k]) || undefined
  const token = v('token_ws')
  const tbk = v('TBK_TOKEN')
  const ordenCompra = v('TBK_ORDEN_COMPRA')
  if (token && !tbk) return { tipo: 'confirmar', token }
  if (token && tbk) return { tipo: 'error', ordenCompra }
  if (tbk) return { tipo: 'anulado', ordenCompra }
  return { tipo: ordenCompra ? 'tiempo' : 'error', ordenCompra }
}

/**
 * La persona puede volver dos veces a `volverA` (o recargar), y además puedes consultar con estadoPago.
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
