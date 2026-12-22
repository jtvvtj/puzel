/**
 * Cobros con dLocal (medios de pago locales en Latinoamérica y otros mercados: tarjetas, efectivo, transferencias).
 * Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: las claves nunca deben llegar al navegador.
 * Documentación: https://docs.dlocal.com/docs/integrate-checkout.md · https://docs.dlocal.com/reference/payins-security.md ·
 * https://docs.dlocal.com/docs/receive-notifications.md
 *
 * Cómo es un cobro (Checkout redirect: dLocal muestra la página de pago, tú no tocas datos de tarjeta):
 *   1. const p = await crearPago({ orden: 'pedido-12', monto: 120, moneda: 'BRL', pais: 'BR',
 *        pagador: { nombre: 'Ana Souza', correo: 'ana@correo.com', documento: '53033315550' },
 *        avisarEn: 'https://tu.app/api/dlocal/aviso', volverA: 'https://tu.app/gracias' })   → manda a la persona a p.irA
 *   2. dLocal avisa por POST a `avisarEn` cada vez que cambia el pago. Ahí, con el cuerpo CRUDO y las cabeceras:
 *        const a = verificarAviso(cuerpoCrudo, req.headers)   // si la firma no calza, lanza error
 *        const r = await consultarPago(a.id, { orden: 'pedido-12', monto: 120, moneda: 'BRL' })
 *        if (r.pagado && primeraVez(r.clave)) entregar()
 *      Responde 200; si no, dLocal reintenta (cada hora por 6 horas y luego cada 12 horas por 4 días). Si al volver la
 *      persona a `volverA` también consultas el pago (con el p.id que guardaste), usa el mismo if: r.clave es una por
 *      pago (sale de dLocal) y la vuelta y el aviso del mismo pago no entregan dos veces.
 *
 * Firma: cada llamada lleva Authorization «V2-HMAC-SHA256, Signature: <HMAC-SHA256 hexadecimal de X-Login + X-Date +
 * cuerpo, con la secret key>». Los avisos llegan firmados igual (revisado 2026-12-21 en docs.dlocal.com).
 * Montos: en la moneda indicada, con decimales (120.5 = 120,50). Los decimales permitidos dependen del país.
 * Claves en .env (dashboard.dlocal.com → Settings → Integration, con el interruptor en Sandbox o Live):
 * DLOCAL_AMBIENTE («sandbox» o «produccion»; obligatoria: las credenciales no dicen de qué ambiente son),
 * DLOCAL_X_LOGIN, DLOCAL_X_TRANS_KEY y DLOCAL_SECRET_KEY.
 * Pruebas: sandbox gratis (https://sandbox.dlocal.com), pero la cuenta la abre el equipo de ventas de dLocal y hay que
 * registrar en el panel la IP pública de tu servidor. En sandbox, `descripcion: '200'` simula pagado y '300' rechazado.
 * dLocal cobra comisión por pago según contrato.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const SANDBOX = 'https://sandbox.dlocal.com'
const PRODUCCION = 'https://api.dlocal.com'
const DONDE = 'dashboard.dlocal.com → Settings → Integration'

export interface ConfigDlocal { login: string; transKey: string; secreto: string; url: string; produccion: boolean }
export function configDlocal(env: Env = process.env): ConfigDlocal {
  const ambiente = env.DLOCAL_AMBIENTE?.trim() ?? ''
  // sin ambiente explícito no se puede saber si las credenciales cobran de verdad: mejor un error que equivocarse
  if (ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('dLocal: falta DLOCAL_AMBIENTE en .env, o está mal escrito. Va «sandbox» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const interruptor = produccion ? 'con el interruptor en Live' : 'con el interruptor en Sandbox'
  const login = env.DLOCAL_X_LOGIN?.trim()
  const transKey = env.DLOCAL_X_TRANS_KEY?.trim()
  const secreto = env.DLOCAL_SECRET_KEY?.trim()
  for (const [nombre, v] of [['DLOCAL_X_LOGIN', login], ['DLOCAL_X_TRANS_KEY', transKey], ['DLOCAL_SECRET_KEY', secreto]] as const) {
    if (!v) throw new Error(`dLocal: falta ${nombre} en .env (se saca en ${DONDE}, ${interruptor}).`)
  }
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.DLOCAL_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { login: login!, transKey: transKey!, secreto: secreto!, url, produccion }
}

/** La firma de dLocal: HMAC-SHA256 en hexadecimal de X-Login + X-Date + cuerpo (vacío en un GET). */
export function firmarDlocal(login: string, fecha: string, cuerpo: string, secreto: string): string {
  return createHmac('sha256', secreto).update(`${login}${fecha}${cuerpo}`, 'utf8').digest('hex')
}

interface ErrorDlocal { code?: number; message?: string; param?: string }
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, llave?: string): Promise<T> {
  const c = configDlocal(env)
  const texto = cuerpo === undefined ? '' : JSON.stringify(cuerpo)
  const fecha = new Date().toISOString()
  const r = await fetch(`${c.url}${ruta}`, {
    method: metodo,
    headers: {
      'x-date': fecha,
      'x-login': c.login,
      'x-trans-key': c.transKey,
      'content-type': 'application/json',
      'x-version': '2.1',
      'user-agent': 'PuzelApp / 1.0',
      authorization: `V2-HMAC-SHA256, Signature: ${firmarDlocal(c.login, fecha, texto, c.secreto)}`,
      ...(llave ? { 'x-idempotency-key': llave } : {}),
    },
    ...(cuerpo === undefined ? {} : { body: texto }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorDlocal & { id?: unknown }) | null
  const codigo = j && typeof j.code === 'number' && typeof j.message === 'string' && j.id === undefined ? j.code : undefined
  if (r.status === 429 || codigo === 6000) throw new Error('dLocal: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (codigo === 3001 || r.status === 401) throw new Error(`dLocal no aceptó tus credenciales (3001): revisa DLOCAL_X_LOGIN, DLOCAL_X_TRANS_KEY y DLOCAL_SECRET_KEY, y que sean del ambiente de DLOCAL_AMBIENTE (${DONDE}).`)
  if (codigo === 3002) throw new Error('dLocal: la IP de tu servidor no está registrada (3002). En sandbox hay que agregar la IP pública de salida en el panel de dLocal.')
  if (codigo === 4000 || r.status === 404) throw new Error('dLocal: no encontró ese pago (404). Revisa el id; un pago de sandbox no se ve en producción ni al revés.')
  if (codigo === 5009) throw new Error('dLocal: ya hay un pago con esa orden (5009). Usa un número de orden nuevo para cada intento de pago.')
  if (!r.ok || !j || codigo !== undefined) throw new Error(`dLocal respondió con un problema (${codigo ?? r.status}): ${(j?.message ?? 'respuesta inesperada').slice(0, 300)}`)
  return j
}

const ORDEN = /^[A-Za-z0-9_.:-]{1,125}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/\S+$/.test(u) && u.length <= 500
const CORREO = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
/** Monto con hasta 2 decimales, mayor que cero. Se compara en centésimos para no depender de cómo se escribió. */
const centesimos = (m: number) => Math.round(m * 100)
const montoValido = (m: unknown) => {
  if (typeof m !== 'number' || !Number.isFinite(m) || m <= 0 || m > 1e12 || Math.abs(centesimos(m) / 100 - m) > 1e-9) throw new Error('dLocal: el monto va mayor que cero y con hasta 2 decimales (120.5 = 120,50), en la moneda del pago.')
  return m
}

export interface NuevoPago {
  /** Tu número de pedido, único por intento de pago (dLocal rechaza una orden repetida). Vuelve como order_id. */
  orden: string
  /** En la moneda indicada, con hasta 2 decimales. */
  monto: number
  /** Código de 3 letras en mayúsculas (BRL, ARS, CLP, MXN, COP, UYU, USD…). */
  moneda: string
  /** País donde se procesa el pago, 2 letras (BR, AR, CL, MX, UY…). */
  pais: string
  /** dLocal pide nombre, correo y documento de quien paga (CPF, DNI, RUT… según el país). */
  pagador: { nombre: string; correo: string; documento: string }
  /** Dirección pública (https) donde dLocal avisa los cambios del pago. */
  avisarEn: string
  /** A dónde vuelve la persona al terminar. No sirve para dar por pagado. */
  volverA: string
  /** Un medio específico (p. ej. «CARD»). Sin esto, la persona elige entre todos los medios del país. */
  medio?: string
  /** Descripción del pago (hasta 200). En sandbox, «200» simula pagado y «300» rechazado. */
  descripcion?: string
  /** Llave para reintentar sin crear dos pagos (hasta 42 caracteres). Por defecto, la orden si cabe. */
  llave?: string
}
/** Crea el pago con la página de pago de dLocal (payment_method_flow REDIRECT). Manda a la persona a `irA`. */
export async function crearPago(p: NuevoPago, env: Env = process.env): Promise<{ id: string; estado: string; irA: string; pruebas: boolean }> {
  if (typeof p.orden !== 'string' || !ORDEN.test(p.orden)) throw new Error('dLocal: la orden va sin espacios (letras, números, guiones), de 1 a 125 caracteres.')
  const monto = montoValido(p.monto)
  if (typeof p.moneda !== 'string' || !/^[A-Z]{3}$/.test(p.moneda)) throw new Error('dLocal: la moneda va con su código de 3 letras en mayúsculas (BRL, ARS, CLP, USD…).')
  if (typeof p.pais !== 'string' || !/^[A-Z]{2}$/.test(p.pais)) throw new Error('dLocal: el país va con su código de 2 letras en mayúsculas (BR, AR, CL, MX, UY…).')
  const g = p.pagador
  if (!g || typeof g.nombre !== 'string' || !g.nombre.trim() || g.nombre.length > 100) throw new Error('dLocal: falta el nombre de quien paga.')
  if (typeof g.correo !== 'string' || !CORREO.test(g.correo) || g.correo.length > 254) throw new Error('dLocal: revisa el correo de quien paga.')
  if (typeof g.documento !== 'string' || !/^[A-Za-z0-9.\-/]{3,30}$/.test(g.documento)) throw new Error('dLocal: falta el documento de quien paga (CPF, DNI, RUT… según el país).')
  if (!URL_OK(p.avisarEn) || !p.avisarEn.startsWith('https://')) throw new Error('dLocal: avisarEn tiene que ser una dirección https pública (dLocal solo avisa por https).')
  if (!URL_OK(p.volverA)) throw new Error('dLocal: volverA tiene que ser una dirección http(s) completa.')
  if (p.medio !== undefined && !/^[A-Z0-9]{2,4}$/.test(p.medio) && p.medio !== 'CARD') throw new Error('dLocal: el medio va con su código (p. ej. CARD).')
  if (p.descripcion !== undefined && (typeof p.descripcion !== 'string' || p.descripcion.length > 200)) throw new Error('dLocal: la descripción tiene hasta 200 caracteres.')
  const llave = p.llave ?? (p.orden.length <= 42 ? p.orden : undefined)
  if (llave !== undefined && !/^[\x21-\x7e]{1,42}$/.test(llave)) throw new Error('dLocal: la llave va sin espacios, hasta 42 caracteres.')
  const { produccion } = configDlocal(env)
  const r = await llamar<{ id?: string; status?: string; redirect_url?: string; order_id?: string }>('POST', '/payments', {
    amount: monto,
    currency: p.moneda,
    country: p.pais,
    payment_method_flow: 'REDIRECT',
    ...(p.medio ? { payment_method_id: p.medio } : {}),
    payer: { name: g.nombre.trim(), email: g.correo, document: g.documento },
    order_id: p.orden,
    ...(p.descripcion !== undefined ? { description: p.descripcion } : {}),
    notification_url: p.avisarEn,
    callback_url: p.volverA,
  }, env, llave)
  if (typeof r.id !== 'string' || !/^[A-Za-z0-9-]{5,80}$/.test(r.id)) throw new Error('dLocal no devolvió el id del pago.')
  // la persona solo se manda a una página de dLocal (nada de redirigir a otro sitio)
  if (typeof r.redirect_url !== 'string' || !/^https:\/\/([a-z0-9-]+\.)*dlocal\.com\/\S*$/.test(r.redirect_url)) throw new Error('dLocal no devolvió una página de pago de dLocal.')
  if (r.order_id !== undefined && r.order_id !== p.orden) throw new Error('dLocal devolvió el pago de otra orden.')
  return { id: r.id, estado: String(r.status ?? ''), irA: r.redirect_url, pruebas: !produccion }
}

export interface ResultadoPago {
  /** true solo si el pago está PAID. */
  pagado: boolean
  /** PENDING · PAID · REJECTED · CANCELLED · AUTHORIZED · VERIFIED · EXPIRED */
  estado: string
  /** Código de estado (200 pagado, 300 rechazado, 302 sin fondos…: docs.dlocal.com, «Payment status codes»). */
  codigo: string
  detalle?: string
  id: string
  orden: string
  monto: number
  moneda: string
  medio?: string
  /** true = sandbox: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por pago (sale de lo que respondió dLocal): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Lo que esperabas: si lo pasas y no calza, es un error y no hay que entregar. */
export interface Esperado { orden?: string; monto?: number; moneda?: string }
const idPago = (id: string) => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{5,80}$/.test(id)) throw new Error('dLocal: el id del pago no tiene el formato esperado.')
  return id
}
/** Pide a dLocal el pago (firmado con tus claves, desde el servidor). Pasa `esperado` con tu pedido. */
export async function consultarPago(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoPago> {
  const { produccion } = configDlocal(env)
  const t = await llamar<{ id: string; status: string; status_code?: string | number; status_detail?: string; order_id: string; amount: number; currency: string; payment_method_id?: string }>('GET', `/payments/${idPago(id)}`, undefined, env)
  const r: ResultadoPago = {
    pagado: t.status === 'PAID',
    estado: t.status,
    codigo: String(t.status_code ?? ''),
    detalle: t.status_detail,
    id: t.id,
    orden: t.order_id,
    monto: Number(t.amount),
    moneda: t.currency,
    medio: t.payment_method_id,
    pruebas: !produccion,
    clave: `dlocal:${t.id}`,
  }
  if (r.id !== id) throw new Error('dLocal devolvió otro pago. No lo marques pagado.')
  if (esperado.orden !== undefined && r.orden !== esperado.orden) throw new Error(`dLocal: el pago es de otra orden (${r.orden}), no de ${esperado.orden}. No lo marques pagado.`)
  if (esperado.monto !== undefined && centesimos(r.monto) !== centesimos(esperado.monto)) throw new Error(`dLocal: el monto pagado (${r.monto} ${r.moneda}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  if (esperado.moneda !== undefined && r.moneda !== esperado.moneda) throw new Error(`dLocal: la moneda del pago (${r.moneda}) no es la del pedido (${esperado.moneda}). No lo marques pagado.`)
  return r
}

export interface Aviso {
  /** id del pago: confírmalo con consultarPago antes de entregar. */
  id: string
  estado: string
  orden?: string
  /** id + estado: sirve para no procesar dos veces el mismo aviso. Para no entregar dos veces usa la `clave` de consultarPago. */
  clave: string
  pruebas: boolean
  pago: Record<string, unknown>
}
type Cabeceras = Record<string, string | string[] | undefined> | Headers
const cabecera = (h: Cabeceras, nombre: string) => {
  const v = h instanceof Headers ? h.get(nombre) : (h[nombre] ?? h[nombre.toLowerCase()])
  return String((Array.isArray(v) ? v[0] : v) ?? '')
}
/**
 * Revisa que el aviso venga de dLocal: la cabecera Authorization trae «V2-HMAC-SHA256, Signature: <firma>», calculada
 * con tu DLOCAL_X_LOGIN, la cabecera X-Date del aviso y el cuerpo crudo, con DLOCAL_SECRET_KEY. Se compara en tiempo
 * constante, y se rechaza si X-Date es de hace más de 7 días. Si algo falla, lanza error: responde 400 y no hagas nada.
 * Aunque calce, confirma con consultarPago.
 */
const AVISO_MAX_ANTIGUEDAD = 7 * 24 * 60 * 60_000
export function verificarAviso(crudo: string | Uint8Array, cabeceras: Cabeceras, env: Env = process.env): Aviso {
  const c = configDlocal(env)
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('dLocal: el aviso viene vacío o es demasiado grande.')
  const fecha = cabecera(cabeceras, 'x-date')
  if (!fecha || fecha.length > 64) throw new Error('dLocal: el aviso no trae la cabecera X-Date.')
  const m = /^V2-HMAC-SHA256,\s*Signature:\s*([a-f0-9]{64})$/i.exec(cabecera(cabeceras, 'authorization').trim())
  const esperada = Buffer.from(firmarDlocal(c.login, fecha, texto, c.secreto), 'hex')
  if (!m || !timingSafeEqual(Buffer.from(m[1]!, 'hex'), esperada)) throw new Error('dLocal: la firma del aviso no calza (revisa DLOCAL_X_LOGIN, DLOCAL_SECRET_KEY y que uses el cuerpo crudo).')
  // X-Date va dentro de la firma: un aviso firmado de hace más de 7 días no se acepta (alguien podría estar repitiendo
  // uno viejo). Los reintentos normales de dLocal llegan antes; se aceptan hasta 5 minutos «del futuro» por relojes desfasados.
  const cuando = Date.parse(fecha)
  if (!Number.isFinite(cuando)) throw new Error('dLocal: la fecha (X-Date) del aviso no se entiende.')
  const ahora = Date.now()
  if (cuando < ahora - AVISO_MAX_ANTIGUEDAD) throw new Error('dLocal: el aviso es de hace más de 7 días; no lo proceses (si es un pago real, confírmalo con consultarPago).')
  if (cuando > ahora + 5 * 60_000) throw new Error('dLocal: la fecha (X-Date) del aviso está en el futuro; revisa la hora de tu servidor.')
  let p: Record<string, unknown>
  try {
    p = JSON.parse(texto)
  } catch {
    throw new Error('dLocal: el aviso no es JSON.')
  }
  if (!p || typeof p !== 'object' || Array.isArray(p) || typeof p.id !== 'string' || typeof p.status !== 'string') throw new Error('dLocal: el aviso no tiene la forma esperada.')
  return { id: idPago(p.id), estado: p.status, orden: typeof p.order_id === 'string' ? p.order_id : undefined, clave: `${p.id}:${p.status}`, pruebas: !c.produccion, pago: p }
}

/**
 * dLocal puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
