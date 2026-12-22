/**
 * Cobros con Asaas (Brasil: Pix, boleto y tarjeta). Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de
 * tu app: la clave de API y el token de avisos nunca deben llegar al navegador.
 * Documentación: https://docs.asaas.com/docs/sandbox · https://docs.asaas.com/docs/sobre-os-webhooks ·
 * https://docs.asaas.com/reference/criar-nova-cobranca
 *
 * Cómo es un cobro:
 *   1. const c = await crearCliente({ nombre: 'Maria Souza', cpfCnpj: '123.456.789-09', correo: 'maria@correo.com.br' })
 *      const cobro = await crearCobro({ cliente: c.id, medio: 'PIX', monto: 4990, vence: '2027-01-10', referencia: 'pedido-12' })
 *      → manda a la persona a cobro.irA (la factura de Asaas, donde paga con Pix, boleto o tarjeta), o muestra el QR:
 *        const qr = await pixDelCobro(cobro.id)   // qr.copiaYPega y qr.imagenBase64
 *   2. Asaas avisa a la URL de webhook de tu cuenta (POST). Ahí, con el cuerpo CRUDO:
 *        const a = verificarAviso(cuerpoCrudo, req.headers['asaas-access-token'])   // si el token no calza, lanza error
 *        if (a.cobroId) { const r = await consultarCobro(a.cobroId, { referencia: 'pedido-12', monto: 4990 }); if (r.pagado && primeraVez(r.clave)) entregar() }
 *      Responde 200 (Asaas entrega cada aviso «al menos una vez»: puede repetirse, y una tarjeta manda PAYMENT_CONFIRMED y
 *      después PAYMENT_RECEIVED). r.clave es una por cobro (sale de Asaas): ni esos dos avisos ni la vuelta de la persona
 *      (si ahí también consultas el cobro, con el mismo if) entregan dos veces.
 *
 * Montos: enteros en centavos de real (R$ 49,90 = 4990).
 * Claves en .env: ASAAS_AMBIENTE («sandbox» o «produccion», siempre), ASAAS_API_KEY (en tu cuenta Asaas →
 * Integrações → Chaves de API; la de sandbox empieza con $aact_hmlg_ y la de producción con $aact_prod_) y
 * ASAAS_WEBHOOK_TOKEN (el «token de autenticação» que tú inventas al crear el webhook; no uses la clave de API).
 * Sandbox gratis (https://sandbox.asaas.com, cuenta aparte; API https://api-sandbox.asaas.com/v3): nadie paga de verdad;
 * simularPago(id) confirma un cobro de prueba (solo sandbox). Asaas cobra una tarifa por cobro recibido según el medio
 * de pago (valores sin confirmar; revisado 2026-12-21).
 * Pagado: PAYMENT_CONFIRMED = pagado pero el dinero aún no está disponible (tarjeta: 32 días); PAYMENT_RECEIVED = el
 * dinero ya está en tu cuenta Asaas. Un Pix pagado a tiempo pasa directo a RECEIVED.
 */
import { createHash, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const SANDBOX = 'https://api-sandbox.asaas.com'
const PRODUCCION = 'https://api.asaas.com'
const DONDE = 'tu cuenta Asaas → Integrações → Chaves de API'

export interface ConfigAsaas { url: string; produccion: boolean }
/** Ambiente y dirección. ASAAS_AMBIENTE es obligatorio y la clave tiene que ser de ese mismo ambiente. */
export function configAsaas(env: Env = process.env): ConfigAsaas {
  const ambiente = env.ASAAS_AMBIENTE?.trim() ?? ''
  if (ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('Asaas: falta ASAAS_AMBIENTE en .env, o está mal escrito. Va «sandbox» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const clave = env.ASAAS_API_KEY?.trim()
  if (clave) {
    // prefijos según https://docs.asaas.com/docs/autenticação-1
    const deProduccion = clave.startsWith('$aact_prod_')
    const deSandbox = clave.startsWith('$aact_hmlg_')
    if (!deProduccion && !deSandbox) throw new Error(`Asaas: ASAAS_API_KEY no parece una clave de Asaas (empieza con $aact_hmlg_ en sandbox o $aact_prod_ en producción; se saca en ${DONDE}). Si tu .env la corta en el $, ponla entre comillas simples.`)
    if (deProduccion && !produccion) throw new Error('Asaas: ASAAS_API_KEY es de producción (cobra de verdad) pero ASAAS_AMBIENTE dice sandbox. Para probar usa la clave de tu cuenta de sandbox ($aact_hmlg_…).')
    if (deSandbox && produccion) throw new Error('Asaas: ASAAS_AMBIENTE dice produccion pero ASAAS_API_KEY es de sandbox ($aact_hmlg_…). Pon la de producción.')
  }
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.ASAAS_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { url, produccion }
}
function claveApi(env: Env): string {
  configAsaas(env)
  const v = env.ASAAS_API_KEY?.trim()
  if (!v) throw new Error(`Asaas: falta ASAAS_API_KEY en .env (se saca en ${DONDE}).`)
  return v
}

interface ErrorAsaas { errors?: { code?: string; description?: string }[] }
const CODIGOS: Record<string, string> = {
  invalid_environment: 'la clave es de otro ambiente (sandbox o producción) que la dirección. Revisa ASAAS_AMBIENTE y ASAAS_API_KEY.',
  access_token_not_found: 'no llegó la clave. Revisa ASAAS_API_KEY en .env.',
  invalid_access_token_format: 'la clave está incompleta o con espacios de más. Cópiala de nuevo.',
  invalid_access_token: 'la clave no vale (fue borrada, desactivada o venció). Crea otra.',
}
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const clave = claveApi(env)
  const c = configAsaas(env)
  const r = await fetch(`${c.url}/v3${ruta}`, {
    method: metodo,
    headers: {
      access_token: clave,
      // Asaas exige User-Agent en las cuentas creadas desde el 13-06-2024
      'user-agent': (env.ASAAS_NOMBRE_APP?.trim() || 'app-hecha-con-puzel').replace(/[^\w .-]/g, '').slice(0, 60),
      accept: 'application/json',
      ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorAsaas) | null
  if (r.status === 429) throw new Error('Asaas: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  const codigo = j?.errors?.[0]?.code ?? ''
  if (r.status === 401 || CODIGOS[codigo]) throw new Error(`Asaas no aceptó ASAAS_API_KEY: ${CODIGOS[codigo] ?? `revisa que esté completa y que sea del ambiente de ASAAS_AMBIENTE (${DONDE}).`}`)
  if (r.status === 404) throw new Error('Asaas: no encontró eso (404). Revisa el id; un cobro de sandbox no se ve en producción ni al revés.')
  if (!r.ok || !j || j.errors?.length) {
    const detalle = j?.errors?.map((e) => e.description ?? e.code).filter(Boolean).join('; ').slice(0, 300) || 'respuesta inesperada'
    throw new Error(`Asaas respondió con un problema (${r.status}): ${detalle}`)
  }
  return j
}

/** CPF (11 números) o CNPJ (14 números) con sus dígitos verificadores. Devuelve solo los números. */
export function documentoValido(doc: string): string {
  const d = String(doc ?? '').replace(/[\s./-]/g, '')
  const dig = (base: string, pesos: number[]) => {
    const s = pesos.reduce((a, p, i) => a + Number(base[i]) * p, 0) % 11
    return s < 2 ? 0 : 11 - s
  }
  const ok =
    /^\d{11}$/.test(d) && !/^(\d)\1+$/.test(d)
      ? dig(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[9]) && dig(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[10])
      : /^\d{14}$/.test(d) && !/^(\d)\1+$/.test(d)
        ? dig(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[12]) && dig(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[13])
        : false
  if (!ok) throw new Error('Asaas: el CPF (11 números) o CNPJ (14 números) no es válido. Revísalo.')
  return d
}

const REFERENCIA = /^[A-Za-z0-9_.:-]{1,100}$/
const ID = /^[A-Za-z0-9_-]{3,64}$/
const idValido = (id: string, que: string) => {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error(`Asaas: el id ${que} no tiene el formato esperado.`)
  return id
}
const montoValido = (m: unknown) => {
  if (!Number.isSafeInteger(m) || (m as number) <= 0) throw new Error('Asaas: el monto va entero y en centavos de real (R$ 49,90 = 4990), mayor que cero.')
  return m as number
}

export interface NuevoCliente { nombre: string; cpfCnpj: string; correo?: string; celular?: string; referencia?: string }
/** Crea el cliente en Asaas (lo pide antes de cobrar). Guarda su id junto a tu cliente para no crearlo dos veces. */
export async function crearCliente(p: NuevoCliente, env: Env = process.env): Promise<{ id: string }> {
  if (!p.nombre?.trim() || p.nombre.length > 200) throw new Error('Asaas: el cliente necesita nombre (hasta 200 caracteres).')
  const cpfCnpj = documentoValido(p.cpfCnpj)
  if (p.correo !== undefined && (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(p.correo) || p.correo.length > 254)) throw new Error('Asaas: revisa el correo.')
  if (p.celular !== undefined && !/^\d{10,11}$/.test(p.celular.replace(/[\s()-]/g, ''))) throw new Error('Asaas: el celular va con DDD y número (10 u 11 números), como 11987654321.')
  if (p.referencia !== undefined && !REFERENCIA.test(p.referencia)) throw new Error('Asaas: la referencia del cliente va sin espacios, hasta 100 caracteres.')
  const r = await llamar<{ id?: string }>('POST', '/customers', {
    name: p.nombre.trim(),
    cpfCnpj,
    ...(p.correo ? { email: p.correo } : {}),
    ...(p.celular ? { mobilePhone: p.celular.replace(/[\s()-]/g, '') } : {}),
    ...(p.referencia ? { externalReference: p.referencia } : {}),
  }, env)
  if (!r.id) throw new Error('Asaas no devolvió el id del cliente.')
  return { id: r.id }
}

export type Medio = 'PIX' | 'BOLETO' | 'CREDIT_CARD' | 'UNDEFINED'
export interface NuevoCobro {
  /** Id del cliente en Asaas (de crearCliente). */
  cliente: string
  /** PIX, BOLETO, CREDIT_CARD o UNDEFINED (la persona elige entre los medios activos de tu cuenta). */
  medio: Medio
  /** En centavos de real, entero. */
  monto: number
  /** Fecha de vencimiento AAAA-MM-DD. */
  vence: string
  /** Tu número de pedido (vuelve como externalReference). */
  referencia: string
  descripcion?: string
}
/** Crea el cobro. `irA` es la factura de Asaas donde la persona paga; `boleto`, el PDF del boleto si corresponde. */
export async function crearCobro(p: NuevoCobro, env: Env = process.env): Promise<{ id: string; estado: string; irA: string; boleto?: string }> {
  idValido(p.cliente, 'del cliente')
  if (!['PIX', 'BOLETO', 'CREDIT_CARD', 'UNDEFINED'].includes(p.medio)) throw new Error('Asaas: el medio va como PIX, BOLETO, CREDIT_CARD o UNDEFINED.')
  const monto = montoValido(p.monto)
  if (typeof p.vence !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.vence) || Number.isNaN(Date.parse(`${p.vence}T00:00:00Z`))) throw new Error('Asaas: la fecha de vencimiento va como AAAA-MM-DD (2027-01-10).')
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('Asaas: la referencia va sin espacios (letras, números, guiones), hasta 100 caracteres.')
  if (p.descripcion !== undefined && p.descripcion.length > 500) throw new Error('Asaas: la descripción tiene hasta 500 caracteres.')
  const r = await llamar<{ id?: string; status?: string; invoiceUrl?: string; bankSlipUrl?: string | null }>('POST', '/payments', {
    customer: p.cliente,
    billingType: p.medio,
    value: monto / 100,
    dueDate: p.vence,
    externalReference: p.referencia,
    ...(p.descripcion ? { description: p.descripcion } : {}),
  }, env)
  if (!r.id || !r.invoiceUrl) throw new Error('Asaas no devolvió el cobro completo.')
  return { id: r.id, estado: r.status ?? 'PENDING', irA: r.invoiceUrl, ...(r.bankSlipUrl ? { boleto: r.bankSlipUrl } : {}) }
}

/** El QR Pix de un cobro: `copiaYPega` (el texto «Pix copia e cola») e `imagenBase64` (PNG para <img src="data:image/png;base64,…">). */
export async function pixDelCobro(id: string, env: Env = process.env): Promise<{ copiaYPega: string; imagenBase64: string; vence?: string }> {
  const r = await llamar<{ payload?: string; encodedImage?: string; expirationDate?: string }>('GET', `/payments/${idValido(id, 'del cobro')}/pixQrCode`, undefined, env)
  if (!r.payload || !r.encodedImage) throw new Error('Asaas no devolvió el QR Pix (¿el cobro es por Pix o UNDEFINED?).')
  return { copiaYPega: r.payload, imagenBase64: r.encodedImage, ...(r.expirationDate ? { vence: r.expirationDate } : {}) }
}

const PAGADOS = new Set(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'])
export interface ResultadoCobro {
  /** true si está pagado (RECEIVED, CONFIRMED o RECEIVED_IN_CASH). */
  pagado: boolean
  /** true solo si el dinero ya está disponible en tu cuenta (RECEIVED o RECEIVED_IN_CASH). */
  disponible: boolean
  /** PENDING · RECEIVED · CONFIRMED · OVERDUE · REFUNDED · … */
  estado: string
  id: string
  referencia: string | null
  /** En centavos. */
  monto: number
  medio: string
  /** true = sandbox: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por cobro (sale de lo que respondió Asaas): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
export interface Esperado { referencia?: string; monto?: number }
/** Pide a Asaas el cobro (con tu clave, desde el servidor). Pasa `esperado` con tu pedido. */
export async function consultarCobro(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoCobro> {
  const c = await llamar<{ id: string; status: string; value: number; billingType: string; externalReference?: string | null; deleted?: boolean }>('GET', `/payments/${idValido(id, 'del cobro')}`, undefined, env)
  const r: ResultadoCobro = {
    pagado: PAGADOS.has(c.status) && !c.deleted,
    disponible: (c.status === 'RECEIVED' || c.status === 'RECEIVED_IN_CASH') && !c.deleted,
    estado: c.status,
    id: c.id,
    referencia: c.externalReference ?? null,
    monto: Math.round(Number(c.value) * 100),
    medio: c.billingType,
    pruebas: !configAsaas(env).produccion,
    clave: `asaas:${c.id}`,
  }
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`Asaas: el cobro es de otra referencia (${r.referencia}), no de ${esperado.referencia}. No lo marques pagado.`)
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`Asaas: el monto del cobro (${r.monto} centavos) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  return r
}

/** Solo en sandbox: confirma el pago de un cobro de prueba (POST /v3/sandbox/payment/{id}/confirm). */
export async function simularPago(id: string, env: Env = process.env): Promise<{ estado: string }> {
  if (configAsaas(env).produccion) throw new Error('Asaas: simularPago funciona solo en sandbox.')
  const r = await llamar<{ status?: string }>('POST', `/sandbox/payment/${idValido(id, 'del cobro')}/confirm`, {}, env)
  return { estado: r.status ?? 'CONFIRMED' }
}

export interface Aviso {
  /** PAYMENT_CREATED, PAYMENT_CONFIRMED, PAYMENT_RECEIVED… */
  tipo: string
  /** El id del evento: sirve para no procesar dos veces el mismo aviso (no viene firmado). Para no entregar dos veces usa la `clave` de consultarCobro. */
  clave: string
  /** Id del cobro (confírmalo con consultarCobro antes de entregar). */
  cobroId: string | null
  aviso: Record<string, unknown>
}
const huella = (x: string) => createHash('sha256').update(x).digest()
/**
 * Revisa que el aviso venga de Asaas: el token de la cabecera asaas-access-token se compara en tiempo constante con
 * ASAAS_WEBHOOK_TOKEN. `crudo` es el cuerpo tal cual llegó. Si algo falla, lanza error: responde 401 y no hagas nada.
 * El aviso no viene firmado: confirma siempre el cobro con consultarCobro.
 */
export function verificarAviso(crudo: string | Uint8Array, tokenCabecera?: string | string[] | null, env: Env = process.env): Aviso {
  const secreto = env.ASAAS_WEBHOOK_TOKEN?.trim()
  if (!secreto) throw new Error('Asaas: falta ASAAS_WEBHOOK_TOKEN en .env (el token que pusiste al crear el webhook en Asaas).')
  if (secreto.length < 16) throw new Error('Asaas: ASAAS_WEBHOOK_TOKEN es muy corto; usa uno largo y al azar (32 caracteres o más).')
  if (secreto === env.ASAAS_API_KEY?.trim() || secreto.startsWith('$aact_')) throw new Error('Asaas: ASAAS_WEBHOOK_TOKEN no puede ser la clave de API (lo pide Asaas). Inventa otro y ponlo también en el webhook.')
  const recibido = String((Array.isArray(tokenCabecera) ? tokenCabecera[0] : tokenCabecera) ?? '')
  if (!recibido || !timingSafeEqual(huella(recibido), huella(secreto))) throw new Error('Asaas: el token del aviso no calza (revisa ASAAS_WEBHOOK_TOKEN y el del webhook en Asaas).')
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('Asaas: el aviso viene vacío o es demasiado grande.')
  let e: { id?: unknown; event?: unknown; payment?: { id?: unknown } }
  try {
    e = JSON.parse(texto)
  } catch {
    throw new Error('Asaas: el aviso no es JSON.')
  }
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.event !== 'string') throw new Error('Asaas: el aviso no tiene la forma esperada (id y event).')
  return { tipo: e.event, clave: e.id, cobroId: typeof e.payment?.id === 'string' ? e.payment.id : null, aviso: e as Record<string, unknown> }
}

/**
 * Asaas puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
