/**
 * Cobros con Openpay (BBVA, México): tarjeta, pago en efectivo en tiendas y transferencia SPEI. Lo agregó Puzel desde la
 * Tienda de conexiones. Va en el servidor de tu app: la llave privada nunca debe llegar al navegador.
 * Documentación: https://documents.openpay.mx/docs/api/index.html (Cargos, Webhooks) · https://documents.openpay.mx/docs/webhooks.html
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ metodo: 'tienda', monto: 25000, descripcion: 'Polera', referencia: 'pedido-12',
 *        cliente: { nombre: 'Ana', apellido: 'Pérez', correo: 'ana@correo.mx' }, ipCliente: req.ip })
 *      Con 'tienda' recibes p.tienda.referencia y p.tienda.codigoBarras (para pagar en efectivo); con 'spei', p.spei.clabe.
 *      Con 'tarjeta' necesitas el token (tokenTarjeta) y el id de dispositivo (sesionDispositivo) que entrega Openpay.js
 *      en el navegador: así el número de la tarjeta nunca pasa por tu servidor.
 *   2. Openpay avisa a tu webhook (charge.succeeded). Ahí:
 *        const a = verificarAviso(cuerpoCrudo, req.headers.authorization)   // usuario y contraseña del webhook
 *        if (a.tipo === 'verification') guarda a.codigoVerificacion y escríbelo en el panel para activar el webhook
 *        if (a.tipo === 'charge.succeeded') { const r = await consultarPago(a.cargoId!, { referencia: 'pedido-12', monto: 25000 }); if (r.aprobado && primeraVez(r.clave)) entregar() }
 *      Responde 200 (Openpay reintenta hasta recibirlo, así que puede llegar dos veces). r.clave es una por cargo (sale de
 *      Openpay): ni el aviso repetido ni la vuelta de la persona (si ahí también consultas el cargo, con el mismo if)
 *      entregan dos veces.
 *
 * Montos: enteros en centavos de peso mexicano (MXN): $250.00 = 25000 (a Openpay se le manda 250.00).
 * Claves en .env: OPENPAY_AMBIENTE («pruebas» o «produccion»; obligatoria porque las llaves de sandbox y de producción
 * se ven iguales), OPENPAY_ID_COMERCIO y OPENPAY_LLAVE_PRIVADA (sk_…; en tu panel de Openpay → Configuración, el de
 * sandbox en sandbox-dashboard.openpay.mx) y OPENPAY_WEBHOOK_USUARIO / OPENPAY_WEBHOOK_CLAVE (el usuario y la contraseña
 * que tú pones al crear el webhook en el panel: Openpay no firma los avisos, solo manda esa autenticación básica).
 * Pruebas: el sandbox (sandbox-api.openpay.mx) no mueve dinero; tarjeta aprobada 4111 1111 1111 1111, rechazada
 * 4222 2222 2222 2220, sin fondos 4444 4444 4444 4448 (documents.openpay.mx, «Pruebas», revisado 2026-12-21). Openpay
 * cobra comisión por venta (monto no revisado). La API pide la IP de quien compra (cabecera X-Forwarded-For).
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'

type Env = Record<string, string | undefined>
const SANDBOX = 'https://sandbox-api.openpay.mx'
const PRODUCCION = 'https://api.openpay.mx'
const DONDE = 'tu panel de Openpay → Configuración (en sandbox: sandbox-dashboard.openpay.mx)'

export interface ConfigOpenpay { comercio: string; llave: string; url: string; produccion: boolean }
export function configOpenpay(env: Env = process.env): ConfigOpenpay {
  const ambiente = env.OPENPAY_AMBIENTE?.trim() ?? ''
  // las llaves de sandbox y de producción se ven iguales (sk_…): sin ambiente explícito no se sabe cuál es
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Openpay: falta OPENPAY_AMBIENTE en .env, o está mal escrito. Va «pruebas» (sandbox) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const comercio = env.OPENPAY_ID_COMERCIO?.trim()
  const llave = env.OPENPAY_LLAVE_PRIVADA?.trim()
  if (!comercio) throw new Error(`Openpay: falta OPENPAY_ID_COMERCIO en .env (el ID de comercio, en ${DONDE}).`)
  if (!/^[a-z0-9]{10,40}$/i.test(comercio)) throw new Error(`Openpay: OPENPAY_ID_COMERCIO no parece un ID de comercio (solo letras y números; está en ${DONDE}).`)
  if (!llave) throw new Error(`Openpay: falta OPENPAY_LLAVE_PRIVADA en .env (la llave privada sk_…, en ${DONDE}).`)
  if (!/^sk_[A-Za-z0-9]{10,}$/.test(llave)) throw new Error(`Openpay: OPENPAY_LLAVE_PRIVADA no parece una llave privada (empieza con sk_; la pública pk_ no sirve aquí; está en ${DONDE}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.OPENPAY_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { comercio, llave, url, produccion }
}

interface ErrorOpenpay { category?: string; description?: string; http_code?: number; error_code?: number; request_id?: string }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, ip?: string): Promise<T> {
  const c = configOpenpay(env)
  const r = await fetch(`${c.url}/v1/${c.comercio}${ruta}`, {
    method: metodo,
    // autenticación básica: la llave privada es el usuario y la contraseña va vacía
    headers: { authorization: `Basic ${Buffer.from(`${c.llave}:`).toString('base64')}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }), ...(ip ? { 'x-forwarded-for': ip } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorOpenpay) | null
  if (r.status === 429) throw new Error('Openpay: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.error_code === 1002) throw new Error(`Openpay no aceptó OPENPAY_LLAVE_PRIVADA o OPENPAY_ID_COMERCIO: revisa que sean del mismo ambiente que OPENPAY_AMBIENTE (${DONDE}).`)
  if (j?.error_code === 1006) throw new Error('Openpay: ya hay un cargo con esa referencia (order_id). Consulta ese cargo en vez de crear otro.')
  if (!r.ok || !j || typeof j.error_code === 'number') throw new Error(`Openpay respondió con un problema (${j?.http_code ?? r.status}): ${j?.description ?? 'respuesta inesperada'}${j?.error_code ? ` [${j.error_code}]` : ''}`)
  return j
}

const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
const REFERENCIA = /^[A-Za-z0-9_.:-]{1,100}$/
const CARGO = /^[a-z0-9]{10,45}$/i

export interface NuevoPago {
  /** tarjeta = con token de Openpay.js · tienda = efectivo en tiendas de conveniencia · spei = transferencia bancaria */
  metodo: 'tarjeta' | 'tienda' | 'spei'
  /** En centavos de MXN, entero: $250.00 = 25000. */
  monto: number
  /** Qué se cobra (hasta 250 caracteres). */
  descripcion: string
  /** Tu número de pedido (order_id): Openpay no deja repetirlo. Vuelve en consultarPago. */
  referencia: string
  cliente: { nombre: string; apellido?: string; correo: string; telefono?: string }
  /** La IP de quien compra (Openpay la pide en todas las llamadas de cobro). */
  ipCliente: string
  /** tarjeta: el token (id) que entrega Openpay.js. Nunca mandes el número de la tarjeta a tu servidor. */
  tokenTarjeta?: string
  /** tarjeta: el device_session_id que entrega Openpay.js (antifraude). */
  sesionDispositivo?: string
  /** tienda y spei: hasta cuándo se puede pagar. */
  venceEn?: Date
}
export interface PagoCreado {
  id: string
  /** completed · in_progress · charge_pending · failed… */
  estado: string
  /** En centavos. */
  monto: number
  /** tienda: la referencia para pagar en efectivo y la imagen del código de barras. */
  tienda?: { referencia: string; codigoBarras?: string }
  /** spei: la CLABE a la que se transfiere, el banco y la referencia (name) que hay que poner. */
  spei?: { clabe: string; banco?: string; referencia?: string; convenio?: string }
  /** true = sandbox: nadie pagó de verdad. */
  pruebas: boolean
}
interface CargoOpenpay {
  id: string
  amount: number
  currency: string
  status: string
  method: string
  order_id?: string | null
  description?: string
  error_message?: string | null
  payment_method?: { type?: string; reference?: string; barcode_url?: string; clabe?: string; bank?: string; name?: string; agreement?: string }
}
const aCentavos = (x: unknown) => Math.round(Number(x) * 100)

/** Crea el cargo en Openpay y dice qué mostrarle a la persona (referencia de tienda o CLABE). */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<PagoCreado> {
  if (!['tarjeta', 'tienda', 'spei'].includes(p.metodo)) throw new Error('Openpay: el método va como tarjeta, tienda o spei.')
  if (!Number.isSafeInteger(p.monto) || p.monto <= 0) throw new Error('Openpay: el monto va entero y en centavos de peso mexicano ($250.00 = 25000), mayor que cero.')
  if (typeof p.descripcion !== 'string' || !p.descripcion.trim() || p.descripcion.length > 250) throw new Error('Openpay: la descripción va con 1 a 250 caracteres.')
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('Openpay: la referencia (tu número de pedido) va sin espacios y con 1 a 100 caracteres.')
  const c = p.cliente
  if (!c || typeof c.nombre !== 'string' || !c.nombre.trim() || c.nombre.length > 100) throw new Error('Openpay: falta el nombre de quien paga.')
  if (c.apellido !== undefined && (typeof c.apellido !== 'string' || c.apellido.length > 100)) throw new Error('Openpay: el apellido va con hasta 100 caracteres.')
  if (typeof c.correo !== 'string' || !CORREO.test(c.correo) || c.correo.length > 100) throw new Error('Openpay: el correo de quien paga no es válido.')
  if (c.telefono !== undefined && !/^\+?[0-9]{10,15}$/.test(c.telefono)) throw new Error('Openpay: el teléfono va solo con números (10 a 15, con + opcional).')
  if (typeof p.ipCliente !== 'string' || !isIP(p.ipCliente)) throw new Error('Openpay: falta la IP de quien compra (ipCliente), que Openpay pide para prevenir fraudes.')
  const cargo: Record<string, unknown> = {
    method: p.metodo === 'tarjeta' ? 'card' : p.metodo === 'tienda' ? 'store' : 'bank_account',
    amount: p.monto / 100,
    currency: 'MXN',
    description: p.descripcion.trim(),
    order_id: p.referencia,
    customer: { name: c.nombre.trim(), ...(c.apellido ? { last_name: c.apellido.trim() } : {}), email: c.correo.trim(), ...(c.telefono ? { phone_number: c.telefono } : {}) },
  }
  if (p.metodo === 'tarjeta') {
    if (typeof p.tokenTarjeta !== 'string' || !/^[a-z0-9]{10,45}$/i.test(p.tokenTarjeta)) throw new Error('Openpay: con tarjeta hace falta el token que entrega Openpay.js (nunca el número de la tarjeta).')
    if (typeof p.sesionDispositivo !== 'string' || !/^[A-Za-z0-9]{10,64}$/.test(p.sesionDispositivo)) throw new Error('Openpay: con tarjeta hace falta sesionDispositivo (el device_session_id de Openpay.js).')
    if (p.venceEn !== undefined) throw new Error('Openpay: venceEn sirve solo para tienda y spei.')
    cargo.source_id = p.tokenTarjeta
    cargo.device_session_id = p.sesionDispositivo
  } else if (p.venceEn !== undefined) {
    const t = p.venceEn.getTime()
    if (!Number.isFinite(t) || t <= Date.now() + 5 * 60_000) throw new Error('Openpay: venceEn tiene que ser una fecha al menos 5 minutos en el futuro.')
    cargo.due_date = p.venceEn.toISOString().replace(/\.\d{3}Z$/, 'Z')
  }
  const r = await llamar<CargoOpenpay>('POST', '/charges', cargo, env, p.ipCliente)
  const pm = r.payment_method
  const res: PagoCreado = { id: r.id, estado: r.status, monto: aCentavos(r.amount), pruebas: !configOpenpay(env).produccion }
  if (p.metodo === 'tienda') {
    if (!pm?.reference) throw new Error('Openpay no devolvió la referencia para pagar en tienda.')
    res.tienda = { referencia: pm.reference, codigoBarras: pm.barcode_url }
  }
  if (p.metodo === 'spei') {
    if (!pm?.clabe) throw new Error('Openpay no devolvió la CLABE para transferir.')
    res.spei = { clabe: pm.clabe, banco: pm.bank, referencia: pm.name, convenio: pm.agreement }
  }
  return res
}

export interface ResultadoPago {
  /** true solo si el cargo está completado (status «completed»). */
  aprobado: boolean
  estado: string
  id: string
  /** En centavos. */
  monto: number
  moneda: string
  referencia: string | null
  metodo: string
  /** true = sandbox: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por cargo (sale de lo que respondió Openpay): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza (otra referencia u otro monto), es un error y no hay que entregar. */
export interface Esperado { referencia?: string; monto?: number }
/** Cómo va un cargo, preguntándole a Openpay (en el aviso o cuando la persona vuelve). Entrega solo si `aprobado`. */
export async function consultarPago(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  if (typeof id !== 'string' || !CARGO.test(id)) throw new Error('Openpay: el id del cargo no tiene el formato esperado (solo letras y números).')
  const o = await llamar<CargoOpenpay>('GET', `/charges/${id}`, undefined, env)
  const r: ResultadoPago = { aprobado: o.status === 'completed', estado: o.status, id: o.id, monto: aCentavos(o.amount), moneda: o.currency, referencia: o.order_id ?? null, metodo: o.method, pruebas: !configOpenpay(env).produccion, clave: `openpay:${o.id}` }
  if (r.id !== id) throw new Error('Openpay devolvió otro cargo del que se pidió. No lo marques pagado.')
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`Openpay: el cargo es de otra referencia (${r.referencia}), no de ${esperado.referencia}. No lo marques pagado.`)
  if (esperado.monto !== undefined && (r.monto !== esperado.monto || r.moneda !== 'MXN')) throw new Error(`Openpay: el monto pagado (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto} MXN). No lo marques pagado.`)
  return r
}

/** Compara dos textos sin delatar por el tiempo cuántas letras calzan (ni el largo). */
function iguales(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

export interface Aviso {
  /** verification · charge.succeeded · charge.failed · charge.cancelled · charge.refunded… */
  tipo: string
  /** Solo en el aviso «verification»: el código para activar el webhook en el panel. */
  codigoVerificacion: string | null
  /** El cargo del aviso, para consultarPago. */
  cargoId: string | null
  /** tipo + cargo: sirve para no procesar dos veces el mismo aviso (no viene firmado). Para no entregar dos veces usa la `clave` de consultarPago. */
  clave: string
  evento: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de tu webhook de Openpay: Openpay no firma los avisos; manda la autenticación básica
 * (usuario y contraseña) que pusiste al crear el webhook. Se compara en tiempo constante con OPENPAY_WEBHOOK_USUARIO y
 * OPENPAY_WEBHOOK_CLAVE. Como eso no prueba el contenido, NO entregues por lo que diga el aviso: usa consultarPago.
 * Si algo falla, lanza error: responde 401 y no hagas nada.
 */
export function verificarAviso(crudo: string | Uint8Array, autorizacion: string | string[] | undefined | null, env: Env = process.env): Aviso {
  const usuario = env.OPENPAY_WEBHOOK_USUARIO?.trim()
  const clave = env.OPENPAY_WEBHOOK_CLAVE?.trim()
  if (!usuario || !clave) throw new Error('Openpay: faltan OPENPAY_WEBHOOK_USUARIO y OPENPAY_WEBHOOK_CLAVE en .env (el usuario y la contraseña que pones al crear el webhook en el panel de Openpay).')
  if (clave.length < 12) throw new Error('Openpay: OPENPAY_WEBHOOK_CLAVE es muy corta; usa al menos 12 caracteres al azar (y la misma en el panel).')
  const h = (Array.isArray(autorizacion) ? autorizacion[0] : autorizacion)?.trim() ?? ''
  const m = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(h)
  if (!m || m[1]!.length > 1024) throw new Error('Openpay: el aviso no trae la autenticación del webhook (cabecera Authorization: Basic).')
  if (!iguales(Buffer.from(m[1]!, 'base64').toString('utf8'), `${usuario}:${clave}`)) throw new Error('Openpay: el usuario o la contraseña del aviso no calzan con OPENPAY_WEBHOOK_USUARIO / OPENPAY_WEBHOOK_CLAVE.')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  if (!cuerpo.length || cuerpo.length > 1_000_000) throw new Error('Openpay: el aviso viene vacío o es demasiado grande.')
  let e: { type?: unknown; verification_code?: unknown; transaction?: { id?: unknown } }
  try {
    e = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Openpay: el aviso no es JSON.')
  }
  if (!e || typeof e !== 'object' || typeof e.type !== 'string' || !/^[a-z._]{3,60}$/.test(e.type)) throw new Error('Openpay: el aviso no tiene la forma de una notificación (falta type).')
  const codigo = e.type === 'verification' && typeof e.verification_code === 'string' ? e.verification_code.slice(0, 64) : null
  const cargoId = typeof e.transaction?.id === 'string' && CARGO.test(e.transaction.id) ? e.transaction.id : null
  if (e.type !== 'verification' && !cargoId) throw new Error('Openpay: el aviso no trae la transacción.')
  return { tipo: e.type, codigoVerificacion: codigo, cargoId, clave: `${e.type}:${cargoId ?? codigo ?? ''}`, evento: e as Record<string, unknown> }
}

/**
 * Openpay puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
