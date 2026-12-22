/**
 * Envíos con Melhor Envio (Brasil): cotizar con varias transportadoras a la vez (Correios, Jadlog y otras), comprar e
 * imprimir la etiqueta y seguir el envío. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app:
 * el token nunca debe llegar al navegador.
 * Documentación: https://docs.melhorenvio.com.br/reference/calculo-de-fretes-por-produtos ·
 * https://docs.melhorenvio.com.br/docs/compra-de-fretes · https://docs.melhorenvio.com.br/docs/webhooks
 *
 *   const opciones = await cotizarEnvio({ desde: '01001-000', hasta: '20040-020', productos: [{ id: 'polera', ancho: 20, alto: 5, largo: 30, peso: 0.3, valor: 4990, cantidad: 1 }] })
 *   // [{ servicio: 1, nombre: 'PAC', empresa: 'Correios', precio: 3779, dias: 9 }, …]   (precio en centavos)
 *   const e = await comprarEtiqueta({ servicio: 1, remitente, destinatario, productos, volumenes })   // agrega al carrito, paga con tu saldo y genera
 *   const { url } = await imprimirEtiquetas([e.id])          // el PDF para imprimir
 *   const s = await seguirEnvios([e.id])                     // s[e.id].estado: released · posted · delivered…
 *
 * Claves en .env: MELHOR_ENVIO_AMBIENTE («sandbox» o «produccion»; obligatoria porque el token no dice de qué ambiente
 * es), MELHOR_ENVIO_TOKEN (el access_token de tu aplicación: Integrações → Área Dev. → tu aplicativo; dura 30 días y se
 * renueva con el refresh_token, que dura 45), MELHOR_ENVIO_CONTACTO (un correo técnico: Melhor Envio exige
 * «nombre de la app (correo)» en el User-Agent) y MELHOR_ENVIO_SECRETO (opcional: el secret de tu aplicativo, para
 * revisar la firma de los avisos).
 * Sandbox gratis (https://sandbox.melhorenvio.com.br, cuenta aparte con R$ 10.000 ficticios; solo Correios y Jadlog;
 * los envíos avanzan de estado solos cada 15 minutos). En producción cada etiqueta se paga con el saldo de tu cuenta
 * (revisado 2026-12-21). Pendiente (no se pudo confirmar en la documentación): la dirección para renovar el token.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const SANDBOX = 'https://sandbox.melhorenvio.com.br'
const PRODUCCION = 'https://melhorenvio.com.br'
const DONDE = 'Integrações → Área Dev. → tu aplicativo'

export interface ConfigMelhorEnvio { url: string; produccion: boolean; token: string; agente: string }
export function configMelhorEnvio(env: Env = process.env): ConfigMelhorEnvio {
  const ambiente = env.MELHOR_ENVIO_AMBIENTE?.trim() ?? ''
  // el token no dice de qué ambiente es: sin ambiente explícito, un error es mejor que comprar en el equivocado
  if (ambiente !== 'sandbox' && ambiente !== 'produccion') throw new Error('Melhor Envio: falta MELHOR_ENVIO_AMBIENTE en .env, o está mal escrito. Va «sandbox» (pruebas) o «produccion» (etiquetas de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const token = env.MELHOR_ENVIO_TOKEN?.trim()
  if (!token) throw new Error(`Melhor Envio: falta MELHOR_ENVIO_TOKEN en .env (el access_token de ${DONDE}, en ${produccion ? 'melhorenvio.com.br' : 'sandbox.melhorenvio.com.br'}).`)
  const contacto = env.MELHOR_ENVIO_CONTACTO?.trim() ?? ''
  if (!/^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+$/.test(contacto) || contacto.length > 254) throw new Error('Melhor Envio: falta MELHOR_ENVIO_CONTACTO en .env (un correo técnico; Melhor Envio lo exige en cada llamada).')
  // el token es un JWT: si ya venció, se avisa antes de llamar (sin mostrarlo)
  const partes = token.split('.')
  if (partes.length === 3) {
    try {
      const exp = Number(JSON.parse(Buffer.from(partes[1]!, 'base64url').toString('utf8')).exp)
      if (exp && exp * 1000 < Date.now()) throw new Error('vencido')
    } catch (e) {
      if ((e as Error).message === 'vencido') throw new Error('Melhor Envio: MELHOR_ENVIO_TOKEN ya venció (duran 30 días). Renuévalo con el refresh_token o autoriza la aplicación de nuevo.')
    }
  }
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.MELHOR_ENVIO_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : SANDBOX
  return { url, produccion, token, agente: `app-hecha-con-puzel (${contacto})` }
}

interface ErrorMe { message?: string; error?: unknown; errors?: Record<string, string[]> | unknown }
async function llamar<T>(ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configMelhorEnvio(env)
  const r = await fetch(`${c.url}/api/v2/me${ruta}`, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json', authorization: `Bearer ${c.token}`, 'user-agent': c.agente },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & ErrorMe) | null
  if (r.status === 429) throw new Error('Melhor Envio: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || (j && !Array.isArray(j) && j.message === 'Unauthenticated.')) throw new Error(`Melhor Envio no aceptó MELHOR_ENVIO_TOKEN: revisa que esté completo, que no haya vencido y que sea del ambiente de MELHOR_ENVIO_AMBIENTE (${DONDE}).`)
  const fallas = j && !Array.isArray(j) ? (j.errors ?? j.error) : undefined
  if (!r.ok || !j || fallas) {
    const detalle = fallas && typeof fallas === 'object' ? Object.entries(fallas as Record<string, unknown>).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : String(v)}`).join('; ') : typeof fallas === 'string' ? fallas : (j && !Array.isArray(j) ? j.message : undefined)
    throw new Error(`Melhor Envio respondió con un problema (${r.status}): ${String(detalle ?? 'respuesta inesperada').slice(0, 300)}`)
  }
  return j
}

const cepValido = (cep: string) => {
  const c = String(cep ?? '').replace(/[\s.-]/g, '')
  if (!/^\d{8}$/.test(c)) throw new Error('Melhor Envio: el CEP tiene 8 números, por ejemplo 01001-000.')
  return c
}
const entero = (v: unknown, que: string, max: number) => {
  if (!Number.isSafeInteger(v) || (v as number) <= 0 || (v as number) > max) throw new Error(`Melhor Envio: ${que} va como número entero mayor que cero (hasta ${max}).`)
  return v as number
}
const peso = (v: unknown) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > 1000) throw new Error('Melhor Envio: el peso va en kilos (0.3 = 300 gramos), mayor que cero.')
  return v
}
const centavos = (v: unknown, que: string) => {
  if (!Number.isSafeInteger(v) || (v as number) < 0) throw new Error(`Melhor Envio: ${que} va entero y en centavos de real (R$ 49,90 = 4990).`)
  return (v as number) / 100
}
const aCentavos = (s: unknown) => Math.round(Number(s) * 100)

export interface Producto {
  id: string
  /** Centímetros, enteros. */
  ancho: number
  alto: number
  largo: number
  /** Kilos (0.3 = 300 g). */
  peso: number
  /** Valor de una unidad en centavos (para el seguro). */
  valor: number
  cantidad: number
}
export interface Opcion {
  /** El número del servicio, para comprarEtiqueta. */
  servicio: number
  nombre: string
  empresa: string
  /** En centavos, con los descuentos y recargos de tu cuenta (custom_price). */
  precio: number
  /** Días hábiles estimados (custom_delivery_time). */
  dias: number
  /** true = sandbox (cotización de prueba). */
  pruebas: boolean
}
/** Cotiza el envío con todas las transportadoras de tu cuenta. Las que no pueden llevarlo no aparecen. */
export async function cotizarEnvio(p: { desde: string; hasta: string; productos: Producto[]; avisoRecibo?: boolean; manoPropia?: boolean }, env: Env = process.env): Promise<Opcion[]> {
  if (!Array.isArray(p.productos) || !p.productos.length || p.productos.length > 100) throw new Error('Melhor Envio: pasa la lista de productos (de 1 a 100).')
  const cuerpo = {
    from: { postal_code: cepValido(p.desde) },
    to: { postal_code: cepValido(p.hasta) },
    products: p.productos.map((x) => {
      if (typeof x.id !== 'string' || !/^[\w.-]{1,64}$/.test(x.id)) throw new Error('Melhor Envio: cada producto necesita un id corto (letras, números, guiones).')
      return { id: x.id, width: entero(x.ancho, 'el ancho (cm)', 300), height: entero(x.alto, 'el alto (cm)', 300), length: entero(x.largo, 'el largo (cm)', 300), weight: peso(x.peso), insurance_value: centavos(x.valor, 'el valor del producto'), quantity: entero(x.cantidad, 'la cantidad', 1000) }
    }),
    ...(p.avisoRecibo || p.manoPropia ? { options: { receipt: !!p.avisoRecibo, own_hand: !!p.manoPropia } } : {}),
  }
  const pruebas = !configMelhorEnvio(env).produccion
  const r = await llamar<unknown>('/shipment/calculate', cuerpo, env)
  if (!Array.isArray(r)) throw new Error('Melhor Envio respondió algo inesperado al cotizar.')
  return r
    .filter((o): o is Record<string, any> => !!o && typeof o === 'object' && !o.error && (o.custom_price ?? o.price) !== undefined)
    .map((o) => ({ servicio: Number(o.id), nombre: String(o.name ?? ''), empresa: String(o.company?.name ?? ''), precio: aCentavos(o.custom_price ?? o.price), dias: Number(o.custom_delivery_time ?? o.delivery_time), pruebas }))
}

export interface Persona {
  nombre: string
  /** CPF (persona) o CNPJ (empresa): solo números. */
  documento: string
  telefono?: string
  correo?: string
  calle: string
  numero: string
  complemento?: string
  barrio: string
  ciudad: string
  /** Sigla del estado: SP, RJ… */
  uf: string
  cep: string
}
function persona(x: Persona, quien: string) {
  const doc = String(x.documento ?? '').replace(/[\s./-]/g, '')
  if (!/^(\d{11}|\d{14})$/.test(doc)) throw new Error(`Melhor Envio: el documento del ${quien} va como CPF (11 números) o CNPJ (14).`)
  for (const [k, v] of [['nombre', x.nombre], ['calle', x.calle], ['numero', x.numero], ['barrio', x.barrio], ['ciudad', x.ciudad]] as const) if (typeof v !== 'string' || !v.trim() || v.length > 200) throw new Error(`Melhor Envio: falta ${k} del ${quien}.`)
  if (!/^[A-Z]{2}$/.test(String(x.uf ?? '').toUpperCase())) throw new Error(`Melhor Envio: el estado del ${quien} va con su sigla (SP, RJ…).`)
  return {
    name: x.nombre.trim(),
    ...(x.telefono ? { phone: x.telefono.replace(/\D/g, '') } : {}),
    ...(x.correo ? { email: x.correo } : {}),
    document: doc.length === 11 ? doc : '',
    company_document: doc.length === 14 ? doc : '',
    address: x.calle.trim(),
    number: x.numero.trim(),
    ...(x.complemento ? { complement: x.complemento } : {}),
    district: x.barrio.trim(),
    city: x.ciudad.trim(),
    country_id: 'BR',
    postal_code: cepValido(x.cep),
    state_abbr: x.uf.toUpperCase(),
  }
}
export interface NuevaEtiqueta {
  /** El `servicio` de la opción elegida en cotizarEnvio. */
  servicio: number
  remitente: Persona
  destinatario: Persona
  productos: { nombre: string; cantidad: number; valor: number }[]
  /** Las cajas: centímetros enteros y kilos. */
  volumenes: { alto: number; ancho: number; largo: number; peso: number }[]
  /** Valor declarado para el seguro, en centavos. Por defecto, la suma de los productos. */
  valorDeclarado?: number
  /** Clave de 44 números de la NF-e. Sin ella, el envío va como «no comercial» (declaración de contenido). */
  notaFiscal?: string
  avisoRecibo?: boolean
  manoPropia?: boolean
}
export interface Etiqueta { id: string; protocolo: string; estado: string; pruebas: boolean }
const idEtiqueta = (id: string) => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(id)) throw new Error('Melhor Envio: el id de la etiqueta no tiene el formato esperado.')
  return id
}
const ids = (lista: string[]) => {
  if (!Array.isArray(lista) || !lista.length || lista.length > 100) throw new Error('Melhor Envio: pasa de 1 a 100 ids de etiquetas.')
  return lista.map(idEtiqueta)
}

/** Paso 1: agrega la etiqueta al carrito de tu cuenta (todavía no paga nada). */
export async function agregarAlCarrito(p: NuevaEtiqueta, env: Env = process.env): Promise<Etiqueta> {
  entero(p.servicio, 'el servicio', 100_000)
  if (!Array.isArray(p.productos) || !p.productos.length) throw new Error('Melhor Envio: la etiqueta necesita al menos un producto.')
  if (!Array.isArray(p.volumenes) || !p.volumenes.length) throw new Error('Melhor Envio: la etiqueta necesita al menos una caja (volumenes).')
  if (p.notaFiscal !== undefined && !/^\d{44}$/.test(p.notaFiscal)) throw new Error('Melhor Envio: la clave de la nota fiscal tiene 44 números.')
  const productos = p.productos.map((x) => {
    if (typeof x.nombre !== 'string' || !x.nombre.trim() || x.nombre.length > 200) throw new Error('Melhor Envio: cada producto necesita nombre.')
    return { name: x.nombre.trim(), quantity: entero(x.cantidad, 'la cantidad', 1000), unitary_value: centavos(x.valor, 'el valor del producto') }
  })
  const suma = p.productos.reduce((a, x) => a + x.valor * x.cantidad, 0)
  const cuerpo = {
    service: p.servicio,
    from: persona(p.remitente, 'remitente'),
    to: persona(p.destinatario, 'destinatario'),
    products: productos,
    volumes: p.volumenes.map((v) => ({ height: entero(v.alto, 'el alto (cm)', 300), width: entero(v.ancho, 'el ancho (cm)', 300), length: entero(v.largo, 'el largo (cm)', 300), weight: peso(v.peso) })),
    options: {
      insurance_value: centavos(p.valorDeclarado ?? suma, 'el valor declarado'),
      receipt: !!p.avisoRecibo,
      own_hand: !!p.manoPropia,
      reverse: false,
      non_commercial: !p.notaFiscal,
      ...(p.notaFiscal ? { invoice: { key: p.notaFiscal } } : {}),
    },
  }
  const r = await llamar<{ id?: string; protocol?: string; status?: string }>('/cart', cuerpo, env)
  if (!r.id) throw new Error('Melhor Envio no devolvió el id de la etiqueta.')
  return { id: r.id, protocolo: String(r.protocol ?? ''), estado: String(r.status ?? 'pending'), pruebas: !configMelhorEnvio(env).produccion }
}

/** Paso 2: paga las etiquetas del carrito con el saldo de tu cuenta (en producción, gasta dinero de verdad). */
export async function pagarEtiquetas(lista: string[], env: Env = process.env): Promise<{ compra: string; estado: string }> {
  const r = await llamar<{ purchase?: { id?: string; status?: string } }>('/shipment/checkout', { orders: ids(lista) }, env)
  if (!r.purchase?.id) throw new Error('Melhor Envio no confirmó la compra (¿tienes saldo suficiente en tu cuenta?).')
  return { compra: r.purchase.id, estado: String(r.purchase.status ?? '') }
}

/** Paso 3: genera las etiquetas pagadas (quedan listas para imprimir). */
export async function generarEtiquetas(lista: string[], env: Env = process.env): Promise<Record<string, boolean>> {
  const pedidos = ids(lista)
  const r = await llamar<Record<string, { status?: boolean; message?: string }>>('/shipment/generate', { orders: pedidos }, env)
  return Object.fromEntries(pedidos.map((id) => [id, r[id]?.status === true]))
}

/** Los tres pasos seguidos: agrega al carrito, paga y genera. Devuelve la etiqueta lista para imprimir. */
export async function comprarEtiqueta(p: NuevaEtiqueta, env: Env = process.env): Promise<Etiqueta & { generada: boolean }> {
  const e = await agregarAlCarrito(p, env)
  await pagarEtiquetas([e.id], env)
  const g = await generarEtiquetas([e.id], env)
  return { ...e, estado: 'released', generada: !!g[e.id] }
}

/** La dirección del PDF para imprimir las etiquetas. `publica: true` hace que el enlace se abra sin iniciar sesión. */
export async function imprimirEtiquetas(lista: string[], o: { publica?: boolean } = {}, env: Env = process.env): Promise<{ url: string }> {
  const r = await llamar<{ url?: string }>('/shipment/print', { mode: o.publica ? 'public' : 'private', orders: ids(lista) }, env)
  if (!urlDeMelhorEnvio(r.url)) throw new Error('Melhor Envio no devolvió una dirección suya (https://…melhorenvio.com.br) para imprimir.')
  return { url: r.url }
}

/** Solo https y de melhorenvio.com.br (o un subdominio, como sandbox.): así no mandas a la persona a otro sitio. */
function urlDeMelhorEnvio(u: unknown): u is string {
  if (typeof u !== 'string' || u.length > 2000 || /\s/.test(u)) return false
  let x: URL
  try {
    x = new URL(u)
  } catch {
    return false
  }
  const h = x.hostname.toLowerCase()
  return x.protocol === 'https:' && !x.username && !x.password && x.port === '' && (h === 'melhorenvio.com.br' || h.endsWith('.melhorenvio.com.br'))
}

export interface Seguimiento {
  /** pending · released · generated · posted · delivered · canceled… */
  estado: string
  /** Código de seguimiento de la transportadora (puede tardar hasta un día hábil después de despachar). */
  codigo: string | null
  protocolo: string
  entregado: string | null
}
/** El estado de cada etiqueta. */
export async function seguirEnvios(lista: string[], env: Env = process.env): Promise<Record<string, Seguimiento>> {
  const pedidos = ids(lista)
  const r = await llamar<Record<string, Record<string, unknown>>>('/shipment/tracking', { orders: pedidos }, env)
  const out: Record<string, Seguimiento> = {}
  for (const id of pedidos) {
    const x = r[id]
    if (!x) continue
    out[id] = { estado: String(x.status ?? ''), codigo: typeof x.tracking === 'string' ? x.tracking : null, protocolo: String(x.protocol ?? ''), entregado: typeof x.delivered_at === 'string' ? x.delivered_at : null }
  }
  return out
}

export interface Aviso {
  /** order.created, order.released, order.posted, order.delivered… */
  tipo: string
  etiqueta: string
  estado: string
  codigo: string | null
  /** tipo + etiqueta: el mismo aviso puede repetirse (Melhor Envio reintenta 5 veces cada 15 minutos). */
  clave: string
  aviso: Record<string, unknown>
}
/**
 * Revisa que el aviso venga de Melhor Envio: HMAC-SHA256 del cuerpo crudo con MELHOR_ENVIO_SECRETO (el secret de tu
 * aplicativo), en base64, comparado en tiempo constante con la cabecera X-ME-Signature. Si algo falla, lanza error.
 */
export function verificarAviso(crudo: string | Uint8Array, firma?: string | string[] | null, env: Env = process.env): Aviso {
  const secreto = env.MELHOR_ENVIO_SECRETO?.trim()
  if (!secreto) throw new Error(`Melhor Envio: falta MELHOR_ENVIO_SECRETO en .env (el secret de ${DONDE}).`)
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  if (!cuerpo.length || cuerpo.length > 1_000_000) throw new Error('Melhor Envio: el aviso viene vacío o es demasiado grande.')
  const esperada = createHmac('sha256', secreto).update(cuerpo).digest()
  const recibida = String((Array.isArray(firma) ? firma[0] : firma) ?? '').trim()
  const bytes = /^[A-Za-z0-9+/]{43}=$/.test(recibida) ? Buffer.from(recibida, 'base64') : Buffer.alloc(0)
  if (bytes.length !== esperada.length || !timingSafeEqual(bytes, esperada)) throw new Error('Melhor Envio: la firma del aviso no calza (revisa MELHOR_ENVIO_SECRETO y que uses el cuerpo crudo).')
  let e: { event?: unknown; data?: Record<string, unknown> }
  try {
    e = JSON.parse(cuerpo.toString('utf8'))
  } catch {
    throw new Error('Melhor Envio: el aviso no es JSON.')
  }
  if (!e || typeof e.event !== 'string' || !e.data || typeof e.data.id !== 'string') throw new Error('Melhor Envio: el aviso no tiene la forma esperada.')
  return { tipo: e.event, etiqueta: e.data.id, estado: String(e.data.status ?? ''), codigo: typeof e.data.tracking === 'string' ? e.data.tracking : null, clave: `${e.event}:${e.data.id}`, aviso: e as Record<string, unknown> }
}

/**
 * Un aviso puede llegar más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
