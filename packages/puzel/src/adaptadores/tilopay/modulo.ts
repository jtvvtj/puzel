/**
 * Cobros con tarjeta en Costa Rica (y Centroamérica) con la página de pago de Tilopay. Lo agregó Puzel desde la Tienda
 * de conexiones. Va en el servidor de tu app: las credenciales nunca deben llegar al navegador.
 * Documentación: https://tilopay.com/en/developers/api/hosted-payment-page/process-payment ·
 * https://tilopay.com/en/developers/api/procesos-operativos/consult · https://tilopay.com/en/developers/entornos
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ monto: 1250000, moneda: 'CRC', referencia: 'pedido-12', volverA: 'https://tu.app/tilopay/vuelta',
 *        cliente: { nombre: 'Ana', apellido: 'Mora', correo: 'ana@correo.cr', telefono: '88888888', direccion: 'Catedral',
 *        ciudad: 'San José', provincia: 'SJ', cp: '10101', pais: 'CR' } })   → manda a la persona a p.irA
 *   2. Tilopay la devuelve a `volverA` con ?order=pedido-12&code=…  Lo que trae esa dirección NO sirve para dar por
 *      pagado (cualquiera puede escribirla, y Tilopay no publica cómo revisar su OrderHash). Siempre:
 *        const r = await consultarPago('pedido-12', { monto: 1250000, moneda: 'CRC' })
 *        if (r.aprobado && primeraVez(r.clave)) entregar()   // primero aprobado: así una vuelta antes de pagar no gasta la clave
 *   3. Si pasas `aviso` (una dirección tuya), Tilopay también manda el resultado por POST, una sola vez y sin firma
 *      revisable: usa leerAviso(cuerpo) solo para saber qué pedido consultar.
 *
 * Montos: enteros en la unidad más chica (céntimos): ₡12 500,00 = 1250000; US$5,00 = 500.
 * Claves en .env: TILOPAY_AMBIENTE («pruebas» o «produccion»; obligatoria porque las credenciales son las mismas en los
 * dos modos: el modo se cambia en el panel de Tilopay), TILOPAY_USUARIO_API, TILOPAY_CLAVE_API y TILOPAY_LLAVE
 * (admin.tilopay.com → Platform integrations / Integraciones). Cada consulta dice en qué modo está la cuenta
 * («environment»): si no calza con TILOPAY_AMBIENTE, se detiene.
 * Pruebas: con el modo de pruebas activo en el panel no se cobra; tarjeta aprobada 4012 0000 0002 0089, rechazada
 * 4012 0000 0002 0121, fecha futura y CVV cualquiera; en la pantalla 3DS el código es 3ds2 (tilopay.com/en/developers,
 * «Test cards», revisado 2026-12-21). Tilopay cobra comisión por venta (según contrato).
 * SINPE Móvil: Tilopay lo ofrece en su SDK del navegador (Tilopay.getSinpeMovil), pero su documentación no dice cómo
 * cobrarlo desde el servidor ni cómo probarlo, así que este módulo no lo hace (pendiente). Si lo activas por el SDK,
 * consultarPago igual sirve para confirmar el pedido.
 */
import { createHash } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://app.tilopay.com'
const DONDE = 'admin.tilopay.com → Platform integrations'

export interface ConfigTilopay { usuario: string; clave: string; llave: string; url: string; produccion: boolean }
export function configTilopay(env: Env = process.env): ConfigTilopay {
  const ambiente = env.TILOPAY_AMBIENTE?.trim() ?? ''
  // pruebas y producción usan la misma dirección y las mismas credenciales: sin ambiente explícito no se sabe
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Tilopay: falta TILOPAY_AMBIENTE en .env, o está mal escrito. Va «pruebas» o «produccion» (cobrar de verdad), sin tildes, y tiene que calzar con el modo que tienes activo en el panel de Tilopay.')
  const produccion = ambiente === 'produccion'
  const usuario = env.TILOPAY_USUARIO_API?.trim()
  const clave = env.TILOPAY_CLAVE_API?.trim()
  const llave = env.TILOPAY_LLAVE?.trim()
  if (!usuario) throw new Error(`Tilopay: falta TILOPAY_USUARIO_API en .env (el usuario de API, en ${DONDE}).`)
  if (!clave) throw new Error(`Tilopay: falta TILOPAY_CLAVE_API en .env (la contraseña de API, en ${DONDE}).`)
  if (!llave) throw new Error(`Tilopay: falta TILOPAY_LLAVE en .env (la llave de integración, en ${DONDE}).`)
  if (!/^[A-Za-z0-9-]{8,100}$/.test(llave)) throw new Error(`Tilopay: TILOPAY_LLAVE no parece una llave de integración (letras, números y guiones; está en ${DONDE}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.TILOPAY_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { usuario, clave, llave, url, produccion }
}

/** El token dura 24 horas: se guarda en memoria hasta 5 minutos antes de vencer. */
const tokens = new Map<string, { token: string; vence: number }>()
// la contraseña no se guarda: solo su huella, para no reusar un token si cambias las credenciales
const llaveToken = (c: ConfigTilopay) => `${c.url}|${c.usuario}|${createHash('sha256').update(c.clave).digest('hex')}`
async function token(c: ConfigTilopay): Promise<string> {
  const k = llaveToken(c)
  const t = tokens.get(k)
  if (t && t.vence > Date.now()) return t.token
  const r = await fetch(`${c.url}/api/v1/login`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ apiuser: c.usuario, password: c.clave }), signal: AbortSignal.timeout(15_000) })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string } | null
  if (r.status === 429) throw new Error('Tilopay: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.error) throw new Error(`Tilopay no aceptó TILOPAY_USUARIO_API / TILOPAY_CLAVE_API: revisa que estén completos (${DONDE}).`)
  if (!r.ok || typeof j?.access_token !== 'string' || !j.access_token) throw new Error(`Tilopay no entregó el permiso para usar su API (${r.status}).`)
  const dura = typeof j.expires_in === 'number' && j.expires_in > 0 ? j.expires_in : 3600
  tokens.set(k, { token: j.access_token, vence: Date.now() + Math.max(60, dura - 300) * 1000 })
  return j.access_token
}

async function llamar<T>(ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configTilopay(env)
  const r = await fetch(`${c.url}/api/v1/${ruta}`, {
    method: 'POST',
    headers: { authorization: `bearer ${await token(c)}`, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { type?: string | number; message?: string; error?: string }) | null
  if (r.status === 429) throw new Error('Tilopay: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.error === 'Unauthorized') {
    tokens.delete(llaveToken(c))
    throw new Error(`Tilopay no aceptó las credenciales: revisa TILOPAY_USUARIO_API, TILOPAY_CLAVE_API y TILOPAY_LLAVE (${DONDE}).`)
  }
  // Tilopay a veces responde 200 con el error en el cuerpo: se mira el «type» (300, 400, 402, 403)
  const tipo = String(j?.type ?? '')
  if (!r.ok || !j || ['300', '400', '402', '403'].includes(tipo)) throw new Error(`Tilopay respondió con un problema (${tipo || r.status}): ${j?.message || 'respuesta inesperada'}`)
  return j
}

const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const REFERENCIA = /^[A-Za-z0-9_-]{1,50}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u) && u.length <= 1000
const TEXTO = (x: unknown, max: number) => typeof x === 'string' && x.trim().length > 0 && x.length <= max
const aTexto = (centimos: number) => `${Math.floor(centimos / 100)}.${String(centimos % 100).padStart(2, '0')}`
/** «12500.00» → 1250000, sin pasar por decimales de punto flotante. */
function aCentimos(x: unknown): number {
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(String(x ?? '').trim())
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '0').padEnd(2, '0')) : Number.NaN
}

export interface NuevoPago {
  /** En céntimos, entero: ₡12 500,00 = 1250000; US$5,00 = 500. */
  monto: number
  moneda: 'CRC' | 'USD'
  /** Tu número de pedido (orderNumber): Tilopay no deja repetirlo NUNCA, ni aunque el pago anterior haya fallado. */
  referencia: string
  /** A dónde vuelve la persona después de pagar (https). */
  volverA: string
  /** Opcional: tu dirección (https) para que Tilopay mande el resultado por POST. */
  aviso?: string
  cliente: { nombre: string; apellido: string; correo: string; telefono: string; direccion: string; direccion2?: string; ciudad: string; provincia: string; cp: string; pais: string }
}
export interface PagoCreado {
  /** La página de pago de Tilopay: manda ahí a la persona. */
  irA: string
  referencia: string
  /** true = TILOPAY_AMBIENTE dice pruebas (confírmalo con consultarPago, que lee el modo real de la cuenta). */
  pruebas: boolean
}

/** Pide a Tilopay la página de pago para este pedido. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<PagoCreado> {
  if (!Number.isSafeInteger(p.monto) || p.monto <= 0) throw new Error('Tilopay: el monto va entero y en céntimos (₡12 500,00 = 1250000), mayor que cero.')
  if (p.moneda !== 'CRC' && p.moneda !== 'USD') throw new Error('Tilopay: la moneda va como CRC o USD.')
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('Tilopay: la referencia (tu número de pedido) va con letras, números, - o _, de 1 a 50 caracteres.')
  if (!URL_OK(p.volverA)) throw new Error('Tilopay: volverA tiene que ser una dirección https completa.')
  if (p.aviso !== undefined && !URL_OK(p.aviso)) throw new Error('Tilopay: aviso tiene que ser una dirección https completa.')
  const c = p.cliente
  if (!c || typeof c !== 'object') throw new Error('Tilopay: faltan los datos de quien paga.')
  if (!TEXTO(c.nombre, 60) || !TEXTO(c.apellido, 60)) throw new Error('Tilopay: faltan el nombre y el apellido de quien paga.')
  if (typeof c.correo !== 'string' || !CORREO.test(c.correo) || c.correo.length > 254) throw new Error('Tilopay: el correo de quien paga no es válido.')
  if (typeof c.telefono !== 'string' || !/^\+?[0-9]{8,15}$/.test(c.telefono)) throw new Error('Tilopay: el teléfono va solo con números (8 a 15, con + opcional).')
  if (!TEXTO(c.direccion, 100) || !TEXTO(c.ciudad, 60)) throw new Error('Tilopay: faltan la dirección y la ciudad de quien paga.')
  if (c.direccion2 !== undefined && (typeof c.direccion2 !== 'string' || c.direccion2.length > 100)) throw new Error('Tilopay: la segunda línea de dirección va con hasta 100 caracteres.')
  if (typeof c.provincia !== 'string' || !/^([A-Z]{2}-)?[A-Z0-9]{1,3}$/.test(c.provincia)) throw new Error('Tilopay: la provincia va como código ISO (SJ o CR-SJ, A, H…).')
  if (typeof c.cp !== 'string' || !/^[A-Za-z0-9 -]{3,10}$/.test(c.cp)) throw new Error('Tilopay: el código postal no es válido.')
  if (typeof c.pais !== 'string' || !/^[A-Z]{2}$/.test(c.pais)) throw new Error('Tilopay: el país va con 2 letras mayúsculas (CR, US, GT…).')
  const cfg = configTilopay(env)
  const j = await llamar<{ type?: string | number; url?: string }>('processPayment', {
    redirect: p.volverA,
    key: cfg.llave,
    amount: aTexto(p.monto),
    currency: p.moneda,
    orderNumber: p.referencia,
    capture: '1',
    billToFirstName: c.nombre.trim(),
    billToLastName: c.apellido.trim(),
    billToAddress: c.direccion.trim(),
    billToAddress2: (c.direccion2 ?? '').trim(),
    billToCity: c.ciudad.trim(),
    billToState: c.provincia,
    billToZipPostCode: c.cp.trim(),
    billToCountry: c.pais,
    billToTelephone: c.telefono,
    billToEmail: c.correo.trim(),
    subscription: '0',
    platform: 'api',
    ...(p.aviso ? { webhook: p.aviso } : {}),
    hashVersion: 'V2',
    token_version: 'v2',
  }, env)
  if (String(j.type) !== '100' || typeof j.url !== 'string' || !/^https:\/\//.test(j.url)) throw new Error('Tilopay no devolvió la dirección de la página de pago.')
  return { irA: j.url, referencia: p.referencia, pruebas: !cfg.produccion }
}

export interface ResultadoPago {
  /** true solo si Tilopay dice que el pago está aprobado (code «1»), por el monto y la moneda esperados. */
  aprobado: boolean
  referencia: string
  /** El id de Tilopay. */
  id: string | null
  /** «Transacción aprobada», «Transacción duplicada»… como lo dice Tilopay. */
  respuesta: string
  /** En céntimos. */
  monto: number
  moneda: string
  /** Últimos 4 de la tarjeta, si vienen. */
  tarjeta: string | null
  /** Para no entregar dos veces: guárdala (primeraVez). */
  clave: string
  /** true = la cuenta estaba en modo de pruebas: nadie pagó de verdad. */
  pruebas: boolean
}
interface TransaccionTilopay { id_tilopay?: number | string; orderNumber?: string; amount?: string | number; currency?: string; code?: string | number; response?: string; last?: string; environment?: string; type?: string }

/** Lo que esperabas: si no calza (otro monto u otra moneda), es un error y no hay que entregar. */
export interface Esperado { monto?: number; moneda?: 'CRC' | 'USD' }
/** Pregunta a Tilopay cómo quedó el pedido. Es la única forma segura de saber si se pagó. Entrega solo si `aprobado`. */
export async function consultarPago(referencia: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  if (typeof referencia !== 'string' || !REFERENCIA.test(referencia)) throw new Error('Tilopay: la referencia (tu número de pedido) va con letras, números, - o _, de 1 a 50 caracteres.')
  const cfg = configTilopay(env)
  const j = await llamar<{ response?: TransaccionTilopay[] }>('consult', { key: cfg.llave, orderNumber: referencia, merchantId: '' }, env)
  const todas = (Array.isArray(j.response) ? j.response : []).filter((x) => String(x.orderNumber ?? '') === referencia)
  if (!todas.length) throw new Error(`Tilopay no tiene un pago con la referencia ${referencia} (puede que la persona no haya terminado de pagar).`)
  // el modo de la cuenta viene en cada transacción: si no calza con TILOPAY_AMBIENTE, mejor parar
  for (const x of todas) {
    const prueba = /^test/i.test(String(x.environment ?? ''))
    if (cfg.produccion && prueba) throw new Error('Tilopay: este pago se hizo con la cuenta en modo de pruebas (nadie pagó de verdad), pero TILOPAY_AMBIENTE dice produccion. No lo marques pagado.')
    if (!cfg.produccion && !prueba) throw new Error('Tilopay: la cuenta está en modo de producción (cobra de verdad) pero TILOPAY_AMBIENTE dice pruebas. Revisa el modo en el panel de Tilopay.')
  }
  const pago = todas.find((x) => /^payment$/i.test(String(x.type ?? 'Payment'))) ?? todas[0]!
  // si hay una anulación o devolución del mismo pedido, ya no está pagado
  const deshecho = todas.some((x) => x !== pago && /refund|revers|void|anula|devol|reembols/i.test(String(x.type ?? '')))
  const r: ResultadoPago = {
    aprobado: String(pago.code ?? '') === '1' && !deshecho,
    referencia,
    id: pago.id_tilopay === undefined ? null : String(pago.id_tilopay),
    respuesta: String(pago.response ?? ''),
    monto: aCentimos(pago.amount),
    moneda: String(pago.currency ?? ''),
    tarjeta: typeof pago.last === 'string' && /^[0-9]{4}$/.test(pago.last) ? pago.last : null,
    clave: `tilopay:${referencia}`,
    pruebas: !cfg.produccion,
  }
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`Tilopay: el monto pagado (${pago.amount} ${r.moneda}) no es el del pedido. No lo marques pagado.`)
  if (esperado.moneda !== undefined && r.moneda !== esperado.moneda) throw new Error(`Tilopay: el pago es en ${r.moneda}, no en ${esperado.moneda}. No lo marques pagado.`)
  return r
}

/**
 * Lee la vuelta (los parámetros de `volverA`) o el aviso por POST, solo para saber de qué pedido se trata. NO dice si
 * se pagó: Tilopay no publica cómo revisar su firma (OrderHash). Después llama a consultarPago(referencia).
 */
export function leerAviso(datos: URLSearchParams | Record<string, unknown> | string | Uint8Array): { referencia: string } {
  let d: Record<string, unknown>
  if (datos instanceof URLSearchParams) d = Object.fromEntries(datos)
  else if (typeof datos === 'string' || datos instanceof Uint8Array) {
    const t = typeof datos === 'string' ? datos : Buffer.from(datos).toString('utf8')
    if (t.length > 100_000) throw new Error('Tilopay: el aviso es demasiado grande.')
    try {
      d = JSON.parse(t)
    } catch {
      d = Object.fromEntries(new URLSearchParams(t))
    }
  } else d = datos
  const ref = d?.order ?? d?.orderNumber
  if (typeof ref !== 'string' || !REFERENCIA.test(ref)) throw new Error('Tilopay: el aviso no trae una referencia de pedido válida (order).')
  return { referencia: ref }
}

/**
 * La persona puede volver dos veces (o llegar la vuelta y el aviso). primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
