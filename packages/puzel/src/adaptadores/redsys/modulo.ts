/**
 * Cobros con Redsys, el TPV Virtual de los bancos españoles (conexión por redirección). Lo agregó Puzel desde la
 * Tienda de conexiones. Va en el servidor de tu app: la clave de firma nunca debe llegar al navegador.
 * Documentación: https://pagosonline.redsys.es/desarrolladores-inicio/documentacion-operativa/firmar-una-operacion/ ·
 * https://pagosonline.redsys.es/desarrolladores-inicio/integrate-con-nosotros/parametros-de-entrada-y-salida/
 *
 * Cómo es un cobro:
 *   1. const p = crearPago({ pedido: '2026A0001234', monto: 4345, avisarA: 'https://tu.app/api/redsys/aviso',
 *        exitoA: 'https://tu.app/gracias', falloA: 'https://tu.app/carrito' })
 *      → responde con p.html (un formulario que se envía solo) o arma tu formulario con p.url y p.campos.
 *   2. Redsys avisa a `avisarA` (POST con Ds_SignatureVersion, Ds_MerchantParameters y Ds_Signature). Ahí:
 *        const r = verificarNotificacion(cuerpoDelFormulario, { pedido: '2026A0001234', monto: 4345 })   // si la firma no calza, lanza error
 *        if (r.aprobado && primeraVez(r.clave)) entregar()
 *      La vuelta de la persona a exitoA sin parámetros firmados no sirve para dar por pagado. Si vuelve con
 *      Ds_MerchantParameters y Ds_Signature, pásalos por verificarNotificacion y usa el mismo if: r.clave es una por
 *      pedido (sale de los datos firmados) y la vuelta y la notificación del mismo pago no entregan dos veces.
 *
 * Firma: HMAC_SHA256_V1 (la clave del comercio, decodificada de Base64, cifra el número de pedido con 3DES y con eso se
 * calcula el HMAC-SHA256 de Ds_MerchantParameters) o HMAC_SHA512_V2 (AES + HMAC-SHA512, la que documenta hoy
 * pagosonline.redsys.es). Se elige con REDSYS_FIRMA; vacío = HMAC_SHA256_V1. Revisado 2026-12-21.
 * Montos: enteros, en la unidad más chica de la moneda (43,45 EUR = 4345). Moneda por su código ISO-4217 numérico (978 = euro).
 *
 * Sin claves en .env usa el ENTORNO DE PRUEBAS con los datos públicos que publica Redsys
 * (https://pagosonline.redsys.es/desarrolladores-inicio/integrate-con-nosotros/tarjetas-y-entornos-de-prueba/): comercio
 * 999008881, terminal 001; no se cobra nada. Tarjeta de prueba VISA 4548 8100 0000 0003, caducidad 12/49, CVV 123.
 * Para cobrar de verdad: REDSYS_AMBIENTE=produccion, REDSYS_CODIGO_COMERCIO (FUC), REDSYS_TERMINAL y REDSYS_CLAVE
 * (los da tu banco al contratar el TPV; la clave está en el Portal de Administración del TPV Virtual).
 */
import { createCipheriv, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
/** Datos PÚBLICOS del entorno de pruebas, publicados por Redsys en su documentación (no cobran). */
const PRUEBAS = { comercio: '999008881', terminal: '001', clave: 'sq7HjrUOBfKmC576ILgskD5srU870gJ7', url: 'https://sis-t.redsys.es:25443/sis/realizarPago' }
const PRODUCCION = 'https://sis.redsys.es/sis/realizarPago'
const VERSIONES = ['HMAC_SHA256_V1', 'HMAC_SHA512_V2'] as const
type Version = (typeof VERSIONES)[number]

export interface ConfigRedsys { comercio: string; terminal: string; clave: string; url: string; firma: Version; produccion: boolean }
export function configRedsys(env: Env = process.env): ConfigRedsys {
  const ambiente = env.REDSYS_AMBIENTE?.trim() ?? ''
  const produccion = ambiente === 'produccion'
  const comercio = env.REDSYS_CODIGO_COMERCIO?.trim()
  const terminal = env.REDSYS_TERMINAL?.trim()
  const clave = env.REDSYS_CLAVE?.trim()
  // un ambiente mal escrito o sin poner con tus datos de verdad dejaría la tienda en pruebas, donde cualquiera «paga»
  // con la tarjeta de prueba pública y el pedido saldría aprobado
  if (ambiente && !produccion && ambiente !== 'pruebas') throw new Error('Redsys: REDSYS_AMBIENTE va como «produccion» (cobrar de verdad) o «pruebas», sin tildes.')
  if (!ambiente && (comercio || clave) && comercio !== PRUEBAS.comercio) throw new Error('Redsys: pusiste tu código de comercio o tu clave pero falta REDSYS_AMBIENTE=produccion en .env (sin eso los pagos serían de prueba).')
  // sin ambiente no se cae solo a pruebas: con la clave pública de pruebas cualquiera puede firmar un aviso de «pago aprobado»
  if (!ambiente) throw new Error('Redsys: falta REDSYS_AMBIENTE en .env: «pruebas» para probar con los datos públicos de Redsys, o «produccion» para cobrar de verdad.')
  if (produccion && (!comercio || !terminal || !clave)) throw new Error('Redsys: para cobrar de verdad faltan REDSYS_CODIGO_COMERCIO, REDSYS_TERMINAL y REDSYS_CLAVE en .env (los da tu banco).')
  if (produccion && comercio === PRUEBAS.comercio) throw new Error('Redsys: REDSYS_AMBIENTE dice produccion pero el código de comercio es el público de pruebas. Pon el FUC que te dio tu banco.')
  const firma = (env.REDSYS_FIRMA?.trim() || 'HMAC_SHA256_V1') as Version
  if (!VERSIONES.includes(firma)) throw new Error('Redsys: REDSYS_FIRMA va vacía, «HMAC_SHA256_V1» o «HMAC_SHA512_V2».')
  const c = { comercio: comercio || PRUEBAS.comercio, terminal: terminal || PRUEBAS.terminal, clave: clave || PRUEBAS.clave }
  if (!/^\d{9}$/.test(c.comercio)) throw new Error('Redsys: REDSYS_CODIGO_COMERCIO (FUC) son 9 números.')
  if (!/^\d{1,3}$/.test(c.terminal)) throw new Error('Redsys: REDSYS_TERMINAL son hasta 3 números (por ejemplo 001).')
  if (firma === 'HMAC_SHA256_V1' && Buffer.from(c.clave, 'base64').length !== 24) throw new Error('Redsys: REDSYS_CLAVE no parece la clave de firma SHA-256 del TPV (32 caracteres en Base64). Cópiala completa del Portal de Administración.')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.REDSYS_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? `${local}/sis/realizarPago` : produccion ? PRODUCCION : PRUEBAS.url
  return { ...c, url, firma, produccion }
}

/** Clave de la operación: la clave del comercio «diversificada» con el número de pedido. */
function claveOperacion(clave: string, pedido: string, version: Version): Buffer {
  if (version === 'HMAC_SHA256_V1') {
    // 3DES-CBC, vector de ceros, pedido rellenado con ceros a múltiplo de 8 (como las librerías oficiales de Redsys)
    const datos = Buffer.from(pedido, 'utf8')
    const relleno = Buffer.concat([datos, Buffer.alloc((8 - (datos.length % 8)) % 8)])
    const c = createCipheriv('des-ede3-cbc', Buffer.from(clave, 'base64'), Buffer.alloc(8))
    c.setAutoPadding(false)
    return Buffer.concat([c.update(relleno), c.final()])
  }
  // HMAC_SHA512_V2: AES-128-CBC con los 16 primeros caracteres de la clave (o rellena con «0»), vector de ceros; la
  // clave de la operación es ese resultado en Base64 (comprobado con el ejemplo oficial de pagosonline.redsys.es)
  const k = Buffer.from(clave.slice(0, 16).padEnd(16, '0'), 'utf8')
  const c = createCipheriv('aes-128-cbc', k, Buffer.alloc(16))
  return Buffer.from(Buffer.concat([c.update(pedido, 'utf8'), c.final()]).toString('base64'), 'utf8')
}
/** La firma (en bytes) de Ds_MerchantParameters tal como va o como llegó, sin decodificar. */
export function firmaBytes(parametros: string, pedido: string, clave: string, version: Version): Buffer {
  return createHmac(version === 'HMAC_SHA256_V1' ? 'sha256' : 'sha512', claveOperacion(clave, pedido, version)).update(parametros, 'utf8').digest()
}
/** Ds_Signature para enviar: Base64 en la V1 (como el manual de redirección) y Base64URL sin relleno en la V2. */
export function firmar(parametros: string, pedido: string, clave: string, version: Version): string {
  const b = firmaBytes(parametros, pedido, clave, version)
  return version === 'HMAC_SHA256_V1' ? b.toString('base64') : b.toString('base64url')
}

const PEDIDO = /^\d{4}[A-Za-z0-9]{0,8}$/
const URL_OK = (u: unknown) => typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(u) && u.length <= 250
const escapar = (x: string) => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;')

export interface NuevoPago {
  /** Número de pedido: de 4 a 12 caracteres, los 4 primeros números (lo recomienda Redsys) y el resto letras o números. Único por intento de pago. */
  pedido: string
  /** Entero en la unidad más chica de la moneda (43,45 EUR = 4345). */
  monto: number
  /** Código numérico ISO-4217 de la moneda. Por defecto 978 (euro). */
  moneda?: string
  /** Tu ruta del servidor donde Redsys manda la notificación firmada (POST). Hasta 250 caracteres. */
  avisarA: string
  /** A dónde vuelve la persona si el pago sale bien / mal. */
  exitoA: string
  falloA: string
  /** Lo que se cobra, como lo verá la persona (hasta 125 caracteres). */
  descripcion?: string
  /** Datos tuyos que Redsys devuelve sin cambios en la notificación (hasta 1024 caracteres). */
  datos?: string
}
export interface Formulario {
  /** A dónde se envía el formulario (POST). */
  url: string
  campos: { Ds_SignatureVersion: string; Ds_MerchantParameters: string; Ds_Signature: string }
  /** Página lista para responder al navegador: un formulario que se envía solo (con botón si no hay JavaScript). */
  html: string
  /** true = entorno de pruebas. */
  pruebas: boolean
}

/** Arma el formulario de pago firmado. No llama a Redsys: lo envía el navegador de la persona. */
export function crearPago(p: NuevoPago, env: Env = process.env): Formulario {
  const c = configRedsys(env)
  if (typeof p.pedido !== 'string' || !PEDIDO.test(p.pedido)) throw new Error('Redsys: el número de pedido va de 4 a 12 caracteres, los 4 primeros números y el resto letras o números (sin espacios).')
  if (!Number.isSafeInteger(p.monto) || p.monto <= 0 || String(p.monto).length > 12) throw new Error('Redsys: el monto va entero, en la unidad más chica de la moneda (43,45 EUR = 4345), mayor que cero y de hasta 12 cifras.')
  const moneda = p.moneda ?? '978'
  if (!/^\d{3}$/.test(moneda)) throw new Error('Redsys: la moneda va con su código numérico ISO-4217 de 3 cifras (978 = euro).')
  if (!URL_OK(p.avisarA) || !URL_OK(p.exitoA) || !URL_OK(p.falloA)) throw new Error('Redsys: avisarA, exitoA y falloA tienen que ser direcciones http(s) completas de hasta 250 caracteres.')
  if (p.descripcion !== undefined && (!p.descripcion.trim() || p.descripcion.length > 125)) throw new Error('Redsys: la descripción tiene hasta 125 caracteres.')
  if (p.datos !== undefined && p.datos.length > 1024) throw new Error('Redsys: los datos tuyos tienen hasta 1024 caracteres.')
  const parametros: Record<string, string> = {
    DS_MERCHANT_AMOUNT: String(p.monto),
    DS_MERCHANT_ORDER: p.pedido,
    DS_MERCHANT_MERCHANTCODE: c.comercio,
    DS_MERCHANT_CURRENCY: moneda,
    DS_MERCHANT_TRANSACTIONTYPE: '0',
    DS_MERCHANT_TERMINAL: c.terminal,
    DS_MERCHANT_MERCHANTURL: p.avisarA,
    DS_MERCHANT_URLOK: p.exitoA,
    DS_MERCHANT_URLKO: p.falloA,
    ...(p.descripcion ? { DS_MERCHANT_PRODUCTDESCRIPTION: p.descripcion.trim() } : {}),
    ...(p.datos !== undefined ? { DS_MERCHANT_MERCHANTDATA: p.datos } : {}),
  }
  const json = Buffer.from(JSON.stringify(parametros), 'utf8')
  const b64 = c.firma === 'HMAC_SHA256_V1' ? json.toString('base64') : json.toString('base64url')
  const campos = { Ds_SignatureVersion: c.firma, Ds_MerchantParameters: b64, Ds_Signature: firmar(b64, p.pedido, c.clave, c.firma) }
  const entradas = Object.entries(campos).map(([k, v]) => `<input type="hidden" name="${k}" value="${escapar(v)}">`).join('')
  const html = `<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Pago</title><body><form id="pago" action="${escapar(c.url)}" method="POST">${entradas}<noscript><button type="submit">Ir a pagar</button></noscript></form><script>document.getElementById('pago').submit()</script></body></html>`
  return { url: c.url, campos, html, pruebas: !c.produccion }
}

export interface Notificacion {
  /** true solo si Ds_Response está entre 0000 y 0099 en una venta (tipo 0). */
  aprobado: boolean
  /** Ds_Response: 0000–0099 autorizada; otro código = denegada (p. ej. 0101 tarjeta caducada). */
  codigo: string
  pedido: string
  /** Entero, en la unidad más chica. */
  monto: number
  moneda: string
  autorizacion?: string
  datos?: string
  /** Una por pedido (sale de los datos firmados): úsala con primeraVez para no entregar dos veces. */
  clave: string
  /** true = entorno de pruebas: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  parametros: Record<string, string>
}
/** Lo que esperabas: si lo pasas y no calza (otro pedido u otro monto), es un error y no hay que entregar. */
export interface Esperado { pedido?: string; monto?: number; moneda?: string }
const deB64 = (x: string) => Buffer.from(x.replace(/-/g, '+').replace(/_/g, '/'), 'base64')

/**
 * Revisa la notificación de Redsys (el formulario POST que llega a `avisarA`, también sirve con los parámetros que trae
 * la persona al volver): recalcula la firma con tu clave y la compara en tiempo constante, y revisa que sea de tu
 * comercio y terminal. Si algo falla, lanza error: no entregues nada.
 */
export function verificarNotificacion(datos: URLSearchParams | Record<string, unknown> | string, esperado: Esperado = {}, env: Env = process.env): Notificacion {
  const c = configRedsys(env)
  const q = typeof datos === 'string' ? new URLSearchParams(datos) : datos
  const leer = (k: string) => {
    const v = q instanceof URLSearchParams ? q.get(k) : q[k]
    return typeof v === 'string' ? v : ''
  }
  const version = leer('Ds_SignatureVersion') as Version
  const b64 = leer('Ds_MerchantParameters')
  const firma = leer('Ds_Signature')
  if (!VERSIONES.includes(version)) throw new Error('Redsys: la notificación no trae una versión de firma conocida (Ds_SignatureVersion).')
  if (!b64 || b64.length > 20_000 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(b64)) throw new Error('Redsys: la notificación no trae Ds_MerchantParameters.')
  if (!firma || firma.length > 200 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(firma)) throw new Error('Redsys: la notificación no trae Ds_Signature.')
  let crudos: Record<string, unknown>
  try {
    crudos = JSON.parse(deB64(b64).toString('utf8'))
  } catch {
    throw new Error('Redsys: Ds_MerchantParameters no se puede leer.')
  }
  if (!crudos || typeof crudos !== 'object' || Array.isArray(crudos)) throw new Error('Redsys: Ds_MerchantParameters no se puede leer.')
  // Redsys manda los nombres con mayúsculas variables (Ds_Order, DS_ORDER): se leen sin importar mayúsculas
  const p: Record<string, string> = {}
  const texto = (v: string) => {
    try {
      return decodeURIComponent(v.replace(/\+/g, ' '))
    } catch {
      return v
    }
  }
  for (const [k, v] of Object.entries(crudos)) if (typeof v === 'string' || typeof v === 'number') p[k.toUpperCase()] = texto(String(v))
  const pedido = p.DS_ORDER ?? ''
  if (!/^[A-Za-z0-9]{4,12}$/.test(pedido)) throw new Error('Redsys: la notificación no trae un número de pedido válido (Ds_Order).')
  const esperada = firmaBytes(b64, pedido, c.clave, version)
  const recibida = deB64(firma)
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) throw new Error('Redsys: la firma de la notificación no calza (revisa REDSYS_CLAVE y que pases los campos tal como llegaron).')
  if (p.DS_MERCHANTCODE !== c.comercio || Number(p.DS_TERMINAL) !== Number(c.terminal)) throw new Error('Redsys: la notificación es de otro comercio o terminal. Se ignora.')
  const codigo = (p.DS_RESPONSE ?? '').padStart(4, '0')
  const n = /^\d{4}$/.test(codigo) ? Number(codigo) : -1
  const r: Notificacion = {
    aprobado: n >= 0 && n <= 99 && (p.DS_TRANSACTIONTYPE ?? '0') === '0',
    codigo,
    pedido,
    monto: /^\d{1,12}$/.test(p.DS_AMOUNT ?? '') ? Number(p.DS_AMOUNT) : Number.NaN,
    moneda: p.DS_CURRENCY ?? '',
    autorizacion: p.DS_AUTHORISATIONCODE?.trim() || undefined,
    datos: p.DS_MERCHANTDATA,
    clave: `redsys:${pedido}`,
    pruebas: !c.produccion,
    parametros: p,
  }
  if (esperado.pedido !== undefined && r.pedido !== esperado.pedido) throw new Error(`Redsys: la notificación es de otro pedido (${r.pedido}), no de ${esperado.pedido}. No lo marques pagado.`)
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`Redsys: el monto pagado (${r.monto}) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  if ((esperado.moneda !== undefined || esperado.monto !== undefined) && r.moneda !== (esperado.moneda ?? '978')) throw new Error(`Redsys: la moneda pagada (${r.moneda}) no es la del pedido. No lo marques pagado.`)
  return r
}

/**
 * Redsys puede notificar más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
