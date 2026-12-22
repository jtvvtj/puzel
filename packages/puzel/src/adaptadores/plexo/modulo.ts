/**
 * Cobros con Plexo (Uruguay: tarjetas, billeteras y redes de cobranza) con su página de pago (Checkout Session). Lo
 * agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la apiKey nunca debe llegar al navegador.
 * Documentación: https://plexo.gitbook.io/rest-api/sessions/checkout-session.md ·
 * https://plexo.gitbook.io/rest-api/operations/callbacks.md
 *
 * Cómo es un cobro:
 *   1. const p = await crearPago({ orden: 'pedido-12', monto: 1490, moneda: 'UYU', avisarEn: 'https://tu.app/api/plexo/aviso', volverA: 'https://tu.app/gracias' })
 *      → manda a la persona a p.irA (la página de pago de Plexo).
 *   2. Plexo avisa por POST a `avisarEn` con el pago. Plexo NO firma esos avisos (su documentación pública no trae firma),
 *      así que del aviso solo se usa el id, y el pago se pide a Plexo con tus credenciales:
 *        const a = leerAviso(cuerpoCrudo)
 *        const r = await consultarPago(a.idPago, { orden: 'pedido-12', monto: 1490, moneda: 'UYU' })
 *        if (r.pagado && primeraVez(r.clave)) entregar()   // r.clave sale de Plexo, no del aviso (que cualquiera puede inventar)
 *      La vuelta a `volverA` tampoco sirve para dar por pagado.
 *
 * Montos: en pesos uruguayos (UYU) o dólares (USD), con hasta 2 decimales (1490.5 = $1.490,50).
 * Claves en .env (las entrega el soporte de Plexo, separadas por ambiente): PLEXO_AMBIENTE («testing» o «produccion»;
 * obligatoria: las credenciales no dicen de qué ambiente son), PLEXO_CLIENT_ID, PLEXO_API_KEY y PLEXO_MERCHANT_ID.
 * Pruebas: ambiente testing (https://api.testing.plexo.com.uy) sin dinero real; tarjeta 4444 3333 2222 1111 aprobada,
 * cualquier CVC y fecha futura (plexo.gitbook.io, «Test cards», revisado 2026-12-21). Plexo cobra comisión según contrato.
 */
type Env = Record<string, string | undefined>
const TESTING = 'https://api.testing.plexo.com.uy'
const PRODUCCION = 'https://api.plexo.com.uy'
const DONDE = 'el soporte de Plexo (credenciales separadas para testing y producción)'
const MONEDAS = ['UYU', 'USD'] as const
type Moneda = (typeof MONEDAS)[number]

export interface ConfigPlexo { clienteId: string; apiKey: string; comercio: number; url: string; produccion: boolean }
export function configPlexo(env: Env = process.env): ConfigPlexo {
  const ambiente = env.PLEXO_AMBIENTE?.trim() ?? ''
  // sin ambiente explícito no se puede saber si las credenciales cobran de verdad: mejor un error que equivocarse
  if (ambiente !== 'testing' && ambiente !== 'produccion') throw new Error('Plexo: falta PLEXO_AMBIENTE en .env, o está mal escrito. Va «testing» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const clienteId = env.PLEXO_CLIENT_ID?.trim()
  const apiKey = env.PLEXO_API_KEY?.trim()
  const comercio = env.PLEXO_MERCHANT_ID?.trim()
  if (!clienteId) throw new Error(`Plexo: falta PLEXO_CLIENT_ID en .env (lo entrega ${DONDE}).`)
  if (!apiKey) throw new Error(`Plexo: falta PLEXO_API_KEY en .env (la entrega ${DONDE}).`)
  if (!comercio) throw new Error(`Plexo: falta PLEXO_MERCHANT_ID en .env (lo entrega ${DONDE}).`)
  if (!/^\d{1,12}$/.test(comercio)) throw new Error('Plexo: PLEXO_MERCHANT_ID va con números solamente.')
  if (clienteId.includes(':')) throw new Error('Plexo: PLEXO_CLIENT_ID no puede llevar «:». Revisa que lo copiaste bien.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.PLEXO_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : TESTING
  return { clienteId, apiKey, comercio: Number(comercio), url, produccion }
}

interface ErrorPlexo { type?: string; status?: number | string; code?: string; message?: string; params?: Record<string, string[]> }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configPlexo(env)
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: { authorization: `Basic ${Buffer.from(`${c.clienteId}:${c.apiKey}`).toString('base64')}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorPlexo) | null
  const error = j?.type === 'api-error' || (!r.ok && j?.code !== undefined)
  const estado = Number(error ? (j?.status ?? r.status) : r.status)
  if (estado === 429) throw new Error('Plexo: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (estado === 401 || j?.code === 'unauthorized') throw new Error('Plexo no aceptó PLEXO_CLIENT_ID y PLEXO_API_KEY (401): revisa que estén completos y que sean del ambiente de PLEXO_AMBIENTE (las de testing no sirven en producción ni al revés).')
  if (estado === 403 || j?.code === 'forbidden') throw new Error('Plexo: tus credenciales no pueden usar ese comercio (403). Revisa que PLEXO_MERCHANT_ID sea el de esas credenciales.')
  if (estado === 404) throw new Error('Plexo: no encontró ese pago (404). Revisa el id; un pago de testing no se ve en producción ni al revés.')
  if (!r.ok || !j || error) {
    const detalle = j?.message ?? (j?.params ? JSON.stringify(j.params).slice(0, 300) : (j?.code ?? 'respuesta inesperada'))
    throw new Error(`Plexo respondió con un problema (${estado}${j?.code ? `, ${j.code}` : ''}): ${String(detalle).slice(0, 300)}`)
  }
  return j
}

const ORDEN = /^[A-Za-z0-9_.:-]{1,64}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u) && u.length <= 1000
const centesimos = (m: number) => Math.round(m * 100)
const montoValido = (m: unknown) => {
  if (typeof m !== 'number' || !Number.isFinite(m) || m <= 0 || m > 1e12 || Math.abs(centesimos(m) / 100 - m) > 1e-9) throw new Error('Plexo: el monto va mayor que cero y con hasta 2 decimales (1490.5 = $1.490,50).')
  return m
}
const moneda = (m: unknown): Moneda => {
  if (!MONEDAS.includes(m as Moneda)) throw new Error('Plexo: la moneda va «UYU» o «USD».')
  return m as Moneda
}

export interface NuevoPago {
  /** Tu número de pedido, único por pago: Plexo rechaza una orden repetida (así no se cobra dos veces). */
  orden: string
  /** Número de factura. Por defecto, la orden. */
  factura?: string
  monto: number
  moneda: Moneda
  /** Dirección https de tu servidor donde Plexo avisa el resultado del pago. */
  avisarEn: string
  /** A dónde vuelve la persona si paga. No sirve para dar por pagado. */
  volverA: string
  /** A dónde vuelve si cancela. */
  cancelarA?: string
}
/** Crea la sesión de pago de Plexo (type checkout). Manda a la persona a `irA`. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ id: string; irA: string; pruebas: boolean }> {
  if (typeof p.orden !== 'string' || !ORDEN.test(p.orden)) throw new Error('Plexo: la orden va sin espacios (letras, números, guiones), de 1 a 64 caracteres.')
  if (p.factura !== undefined && (typeof p.factura !== 'string' || !ORDEN.test(p.factura))) throw new Error('Plexo: la factura va sin espacios, de 1 a 64 caracteres.')
  const monto = montoValido(p.monto)
  const mon = moneda(p.moneda)
  if (!URL_OK(p.avisarEn) || !p.avisarEn.startsWith('https://')) throw new Error('Plexo: avisarEn tiene que ser una dirección https de tu servidor.')
  if (!URL_OK(p.volverA) || (p.cancelarA !== undefined && !URL_OK(p.cancelarA))) throw new Error('Plexo: volverA y cancelarA tienen que ser direcciones http(s) completas.')
  const c = configPlexo(env)
  const s = await llamar<{ id?: string; type?: string; actions?: { href?: string; method?: string }[] }>('POST', '/v1/sessions', {
    merchantId: c.comercio,
    referenceId: p.orden,
    type: 'checkout',
    paymentRequest: { referenceId: p.orden, invoiceNumber: p.factura ?? p.orden, amount: { total: monto, currency: mon }, metadata: { orden: p.orden } },
    settings: {
      callbacks: { paymentCallbackUrl: p.avisarEn },
      redirects: { defaultUrl: p.volverA, ...(p.cancelarA ? { cancelUrl: p.cancelarA } : {}) },
    },
  }, env)
  if (typeof s.id !== 'string' || !/^[0-9a-f]{32}$/.test(s.id)) throw new Error('Plexo no devolvió el id de la sesión de pago.')
  const ir = s.actions?.find((a) => a.method === 'REDIRECT')?.href
  // la persona solo se manda a una página de Plexo (nada de redirigir a otro sitio)
  if (typeof ir !== 'string' || !/^https:\/\/([a-z0-9-]+\.)*plexo\.com\.uy\/\S*$/.test(ir)) throw new Error('Plexo no devolvió una página de pago de Plexo.')
  return { id: s.id, irA: ir, pruebas: !c.produccion }
}

export interface ResultadoPago {
  /** true solo si el pago está approved (cobrado). */
  pagado: boolean
  /** created · pending · authorized · approved · denied · cancelled · refunded · partially-refunded · expired · failed */
  estado: string
  id: string
  orden: string
  monto: number
  moneda: string
  /** true = ambiente testing: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por pago (sale de lo que respondió Plexo): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza, es un error y no hay que entregar. */
export interface Esperado { orden?: string; monto?: number; moneda?: Moneda }
const idPago = (id: unknown) => {
  if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) throw new Error('Plexo: el id del pago no tiene el formato esperado (32 letras y números).')
  return id
}
/** Pide a Plexo el pago (con tus credenciales, desde el servidor). Pasa `esperado` con tu pedido. */
export async function consultarPago(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  const c = configPlexo(env)
  const t = await llamar<{ id: string; referenceId: string; status: string; amount?: { total?: number | string; currency?: string }; merchant?: { id?: number | string } }>('GET', `/v1/payments/${idPago(id)}`, undefined, env)
  const r: ResultadoPago = {
    pagado: t.status === 'approved',
    estado: t.status,
    id: t.id,
    orden: t.referenceId,
    monto: Number(t.amount?.total),
    moneda: String(t.amount?.currency ?? ''),
    pruebas: !c.produccion,
    clave: `plexo:${t.id}`,
  }
  if (r.id !== id) throw new Error('Plexo devolvió otro pago. No lo marques pagado.')
  if (t.merchant?.id !== undefined && Number(t.merchant.id) !== c.comercio) throw new Error('Plexo: el pago es de otro comercio, no del de PLEXO_MERCHANT_ID. No lo marques pagado.')
  if (esperado.orden !== undefined && r.orden !== esperado.orden) throw new Error(`Plexo: el pago es de otra orden (${r.orden}), no de ${esperado.orden}. No lo marques pagado.`)
  if (esperado.monto !== undefined && centesimos(r.monto) !== centesimos(esperado.monto)) throw new Error(`Plexo: el monto del pago (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  if (esperado.moneda !== undefined && r.moneda !== esperado.moneda) throw new Error(`Plexo: la moneda del pago (${r.moneda}) no es la del pedido (${esperado.moneda}). No lo marques pagado.`)
  return r
}

/**
 * Lee el aviso de Plexo. Como Plexo no lo firma, NO confíes en nada de lo que dice: solo se saca el id del pago para
 * pedírselo a Plexo con consultarPago. `clave` (id + estado que dice el aviso) la puede inventar cualquiera: sirve como
 * mucho para no consultar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPago.
 */
export function leerAviso(crudo: string | Uint8Array): { idPago: string; clave: string } {
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('Plexo: el aviso viene vacío o es demasiado grande.')
  let p: { id?: unknown; status?: unknown }
  try {
    p = JSON.parse(texto)
  } catch {
    throw new Error('Plexo: el aviso no es JSON.')
  }
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('Plexo: el aviso no tiene la forma esperada.')
  const id = idPago(p.id)
  return { idPago: id, clave: `${id}:${typeof p.status === 'string' ? p.status.slice(0, 40) : ''}` }
}

/**
 * Plexo puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
