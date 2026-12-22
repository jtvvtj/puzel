/**
 * Envíos con Envia.com: cotizar con varias paqueterías, comprar la guía (etiqueta) y seguir el envío. Sirve en México,
 * Colombia, Perú, Chile y más países. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app.
 * Documentación: https://docs.envia.com/docs/quickstart · https://docs.envia.com/reference/create-shipping-label ·
 * https://docs.envia.com/docs/errors-shipping-api
 *
 *   import { cotizar, crearEtiqueta, rastrear } from './conexiones/envia.ts'
 *   const o = await cotizar({ origen, destino, paquetes: [{ contenido: 'Poleras', peso: 2.5, largo: 30, ancho: 20, alto: 10, valor: 1200 }],
 *     paqueterias: ['dhl', 'fedex', 'estafeta'] })      // o.opciones, de la más barata a la más cara
 *   const g = await crearEtiqueta({ origen, destino, paquetes, paqueteria: 'dhl', servicio: o.opciones[0].servicio, llave: 'pedido-12' })
 *   const r = await rastrear([g.guia])                   // r[0].estado, r[0].eventos
 *   (origen y destino: { nombre, telefono, calle, numero, ciudad, estado, pais: 'MX', cp })
 *
 * Claves en .env: ENVIA_AMBIENTE («pruebas» o «produccion»; obligatoria porque el token no dice de qué ambiente es: cada
 * uno funciona solo donde se creó) y ENVIA_TOKEN (en tu cuenta de Envia → Desarrolladores; para pruebas, una cuenta
 * aparte en accounts-sandbox.envia.com). En pruebas (api-test.envia.com) no se generan guías ni cobros reales.
 * En producción, cada guía se cobra de tu saldo en Envia (en la moneda de tu cuenta). Revisado 2026-12-21.
 * Ojo: Envia contesta los errores con HTTP 200 y "meta": "error"; este módulo los convierte en errores. Si crear la
 * guía se corta por tiempo, puede que la guía exista y se haya cobrado igual: revisa en tu panel antes de reintentar.
 */

type Env = Record<string, string | undefined>
const PRUEBAS = 'https://api-test.envia.com'
const PRODUCCION = 'https://api.envia.com'
const DONDE = 'tu cuenta de Envia → Desarrolladores'

export interface ConfigEnvia { token: string; url: string; produccion: boolean }
export function configEnvia(env: Env = process.env): ConfigEnvia {
  const ambiente = env.ENVIA_AMBIENTE?.trim() ?? ''
  // el token no dice de qué ambiente es: un error es mejor que comprar guías reales creyendo que es de prueba
  if (ambiente !== 'pruebas' && ambiente !== 'produccion') throw new Error('Envia: falta ENVIA_AMBIENTE en .env, o está mal escrito. Va «pruebas» (sandbox, sin cobros) o «produccion» (guías reales, se cobran), sin tildes.')
  const produccion = ambiente === 'produccion'
  const token = env.ENVIA_TOKEN?.trim()
  if (!token) throw new Error(`Envia: falta ENVIA_TOKEN en .env (se crea en ${DONDE}${produccion ? '' : '; para pruebas, en tu cuenta de accounts-sandbox.envia.com'}).`)
  if (!/^[A-Za-z0-9._-]{16,4096}$/.test(token)) throw new Error(`Envia: ENVIA_TOKEN no parece un token de Envia (cópialo completo desde ${DONDE}).`)
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.ENVIA_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : PRUEBAS
  return { token, url, produccion }
}

interface RespuestaEnvia<T> { meta?: string; data?: T; error?: { code?: number; message?: string; description?: string }; code?: number; message?: string; reference?: string }
async function llamar<T>(ruta: string, cuerpo: unknown, env: Env): Promise<T> {
  const c = configEnvia(env)
  let r: Response
  try {
    r = await fetch(`${c.url}${ruta}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${c.token}`, 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(15_000),
    })
  } catch (e) {
    if (ruta === '/ship/generate/' && (e as Error)?.name === 'TimeoutError') throw new Error('Envia tardó demasiado en crear la guía. Puede que se haya creado y cobrado igual: revisa en tu panel de Envia antes de reintentar.')
    throw e
  }
  const j = (await r.json().catch(() => null)) as RespuestaEnvia<T> | null
  if (r.status === 429) throw new Error('Envia: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || j?.code === 401) throw new Error(`Envia no aceptó ENVIA_TOKEN: revisa que esté completo y que sea del mismo ambiente que ENVIA_AMBIENTE (los de prueba solo sirven en pruebas; ${DONDE}).`)
  if (j?.meta === 'error' || (j?.error && typeof j.error === 'object')) {
    const e = j.error
    throw new Error(`Envia respondió con un problema${e?.code ? ` (${e.code})` : ''}: ${e?.message ?? e?.description ?? 'sin detalle'}${e?.description && e.message && e.description !== e.message ? ` — ${e.description}` : ''}`)
  }
  // una respuesta sin «meta» también es un error (excepción no controlada de Envia)
  if (!r.ok || !j || typeof j.meta !== 'string' || j.data === undefined) {
    if (ruta === '/ship/generate/') throw new Error(`Envia respondió algo inesperado al crear la guía (${r.status}). Puede que se haya creado igual: revisa en tu panel antes de reintentar.${j?.reference ? ` Referencia: ${j.reference}` : ''}`)
    throw new Error(`Envia respondió con un problema (${j?.code ?? r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  }
  return j.data
}

export interface Direccion {
  nombre: string
  telefono: string
  calle: string
  /** Número de la casa o edificio. Para cotizar puede faltar; para la guía es obligatorio. */
  numero?: string
  ciudad: string
  /** Código del estado o región como lo pide Envia (NL, CX, JAL…; ver docs.envia.com/reference/addresses). */
  estado: string
  /** País, 2 letras (MX, CO, PE, CL…). */
  pais: string
  cp: string
  empresa?: string
  correo?: string
}
export interface Paquete {
  /** Qué va dentro. */
  contenido: string
  /** Kilos (o libras con unidadPeso 'LB'). */
  peso: number
  /** Centímetros (o pulgadas con unidadMedida 'IN'). */
  largo: number
  ancho: number
  alto: number
  /** Valor declarado del contenido, en la moneda de tu cuenta. */
  valor?: number
  /** Cuántas cajas iguales (por defecto 1). */
  cantidad?: number
  tipo?: 'box' | 'envelope' | 'pallet'
  unidadPeso?: 'KG' | 'LB'
  unidadMedida?: 'CM' | 'IN'
}

const TEXTO = (x: unknown, max: number) => typeof x === 'string' && x.trim().length > 0 && x.length <= max
const PAQUETERIA = /^[a-z0-9_]{2,40}$/
function direccion(d: Direccion, cual: string, conNumero: boolean) {
  if (!d || typeof d !== 'object') throw new Error(`Envia: falta la dirección de ${cual}.`)
  if (!TEXTO(d.nombre, 100)) throw new Error(`Envia: falta el nombre en la dirección de ${cual}.`)
  if (typeof d.telefono !== 'string' || !/^\+?[0-9 ]{7,20}$/.test(d.telefono)) throw new Error(`Envia: el teléfono de ${cual} va solo con números (y + opcional).`)
  if (!TEXTO(d.calle, 200)) throw new Error(`Envia: falta la calle en la dirección de ${cual}.`)
  if (conNumero && !TEXTO(d.numero, 20)) throw new Error(`Envia: para la guía hace falta el número de la calle en la dirección de ${cual}.`)
  if (d.numero !== undefined && !TEXTO(d.numero, 20)) throw new Error(`Envia: el número de la calle de ${cual} va con hasta 20 caracteres.`)
  if (!TEXTO(d.ciudad, 100)) throw new Error(`Envia: falta la ciudad en la dirección de ${cual}.`)
  if (typeof d.estado !== 'string' || !/^[A-Za-z0-9]{1,5}$/.test(d.estado)) throw new Error(`Envia: el estado de ${cual} va como código corto (NL, CX, JAL…).`)
  if (typeof d.pais !== 'string' || !/^[A-Z]{2}$/.test(d.pais)) throw new Error(`Envia: el país de ${cual} va con 2 letras mayúsculas (MX, CO, PE…).`)
  if (typeof d.cp !== 'string' || !/^[A-Za-z0-9 -]{3,10}$/.test(d.cp)) throw new Error(`Envia: el código postal de ${cual} no es válido.`)
  if (d.correo !== undefined && (typeof d.correo !== 'string' || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(d.correo))) throw new Error(`Envia: el correo de ${cual} no es válido.`)
  return { name: d.nombre.trim(), phone: d.telefono, street: d.calle.trim(), ...(d.numero ? { number: d.numero.trim() } : {}), city: d.ciudad.trim(), state: d.estado, country: d.pais, postalCode: d.cp.trim(), ...(d.empresa ? { company: d.empresa.slice(0, 100) } : {}), ...(d.correo ? { email: d.correo } : {}) }
}
const positivo = (x: unknown, max: number) => typeof x === 'number' && Number.isFinite(x) && x > 0 && x <= max
function paquetes(ps: Paquete[]) {
  if (!Array.isArray(ps) || !ps.length || ps.length > 50) throw new Error('Envia: el envío necesita entre 1 y 50 paquetes.')
  return ps.map((p) => {
    if (!TEXTO(p.contenido, 100)) throw new Error('Envia: cada paquete necesita decir qué contiene (hasta 100 caracteres).')
    if (!positivo(p.peso, 10_000)) throw new Error('Envia: el peso de cada paquete va mayor que cero (en kilos, o libras con unidadPeso LB).')
    if (![p.largo, p.ancho, p.alto].every((x) => positivo(x, 1_000))) throw new Error('Envia: largo, ancho y alto de cada paquete van mayores que cero (en centímetros, o pulgadas con unidadMedida IN).')
    if (p.valor !== undefined && (typeof p.valor !== 'number' || !Number.isFinite(p.valor) || p.valor < 0)) throw new Error('Envia: el valor declarado va como número, cero o más.')
    if (p.cantidad !== undefined && (!Number.isInteger(p.cantidad) || p.cantidad < 1 || p.cantidad > 100)) throw new Error('Envia: la cantidad de cajas va entera, de 1 a 100.')
    if (p.tipo !== undefined && !['box', 'envelope', 'pallet'].includes(p.tipo)) throw new Error('Envia: el tipo de paquete va como box, envelope o pallet.')
    if (p.unidadPeso !== undefined && p.unidadPeso !== 'KG' && p.unidadPeso !== 'LB') throw new Error('Envia: unidadPeso va como KG o LB.')
    if (p.unidadMedida !== undefined && p.unidadMedida !== 'CM' && p.unidadMedida !== 'IN') throw new Error('Envia: unidadMedida va como CM o IN.')
    return { type: p.tipo ?? 'box', content: p.contenido.trim(), amount: p.cantidad ?? 1, declaredValue: p.valor ?? 0, weightUnit: p.unidadPeso ?? 'KG', lengthUnit: p.unidadMedida ?? 'CM', weight: p.peso, dimensions: { length: p.largo, width: p.ancho, height: p.alto } }
  })
}

export interface Opcion {
  paqueteria: string
  /** El código del servicio: va tal cual a crearEtiqueta. */
  servicio: string
  descripcion: string
  /** Cuánto tarda, en palabras de la paquetería («2-4 días»). */
  demora: string | null
  precio: number
  moneda: string
  /** true = hay que dejar el paquete en una sucursal (no pasan a buscarlo). */
  dejarEnSucursal: boolean
}
export interface Cotizacion {
  /** De la más barata a la más cara. */
  opciones: Opcion[]
  /** Las paqueterías que no cotizaron y por qué (sin cobertura, nombre mal escrito…). */
  sinCotizar: { paqueteria: string; motivo: string }[]
  /** true = ambiente de pruebas. */
  pruebas: boolean
}
interface TarifaEnvia { carrier: string; service: string; serviceDescription?: string; deliveryEstimate?: string; totalPrice: number; currency: string; dropOff?: number }

/** Cotiza con cada paquetería (Envia cotiza una por llamada; se piden todas a la vez). */
export async function cotizar(p: { origen: Direccion; destino: Direccion; paquetes: Paquete[]; paqueterias: string[] }, env: Env = process.env): Promise<Cotizacion> {
  const lista = [...new Set(p.paqueterias ?? [])]
  if (!lista.length || lista.length > 10 || lista.some((x) => typeof x !== 'string' || !PAQUETERIA.test(x))) throw new Error('Envia: di entre 1 y 10 paqueterías, en minúsculas como las nombra Envia (dhl, fedex, estafeta…).')
  const cuerpo = { origin: direccion(p.origen, 'origen', false), destination: direccion(p.destino, 'destino', false), packages: paquetes(p.paquetes) }
  const { produccion } = configEnvia(env)
  const res = await Promise.allSettled(lista.map((carrier) => llamar<TarifaEnvia[]>('/ship/rate/', { ...cuerpo, shipment: { type: 1, carrier } }, env)))
  const opciones: Opcion[] = []
  const sinCotizar: Cotizacion['sinCotizar'] = []
  res.forEach((r, i) => {
    if (r.status === 'rejected') return void sinCotizar.push({ paqueteria: lista[i]!, motivo: (r.reason as Error).message })
    for (const t of Array.isArray(r.value) ? r.value : []) {
      if (typeof t.totalPrice !== 'number' || !t.service) continue
      opciones.push({ paqueteria: t.carrier, servicio: t.service, descripcion: (t.serviceDescription ?? t.service).trim(), demora: t.deliveryEstimate ?? null, precio: t.totalPrice, moneda: t.currency, dejarEnSucursal: t.dropOff === 1 })
    }
  })
  // si todas fallaron por lo mismo (token, ambiente), que se vea el error
  if (!opciones.length && sinCotizar.length === lista.length && /ENVIA_TOKEN|ENVIA_AMBIENTE|429/.test(sinCotizar[0]!.motivo)) throw new Error(sinCotizar[0]!.motivo)
  opciones.sort((a, b) => a.precio - b.precio)
  return { opciones, sinCotizar, pruebas: !produccion }
}

export interface Etiqueta {
  /** Número de guía (para rastrear). */
  guia: string
  paqueteria: string
  servicio: string
  /** Dirección del archivo de la etiqueta para imprimir. */
  etiqueta: string
  /** Página pública de seguimiento. */
  seguimiento: string | null
  /** Una guía por caja, si son varias. */
  guias: string[]
  precio: number
  moneda: string
  /** true = ambiente de pruebas: la guía no sirve para enviar ni se cobró. */
  pruebas: boolean
}
interface GuiaEnvia { carrier: string; service: string; trackingNumber: string; trackUrl?: string; label: string; packages?: { trackingNumber?: string }[]; totalPrice: number; currency: string }

/** Guías ya compradas en este servidor, por llave: reintentar con la misma llave no compra otra. */
const compradas = new Map<string, Etiqueta>()
/**
 * Compra la guía con la paquetería y el servicio elegidos (de cotizar). En producción se cobra de tu saldo.
 * `llave` (tu número de pedido) evita comprar dos veces si se reintenta en este mismo servidor; Envia no tiene una
 * llave propia, así que guarda la guía en tu base de datos y no la crees de nuevo si ya la tienes.
 */
export async function crearEtiqueta(p: { origen: Direccion; destino: Direccion; paquetes: Paquete[]; paqueteria: string; servicio: string; formato?: 'PDF' | 'PNG' | 'ZPL' | 'ZPLII' | 'EPL'; tamano?: 'PAPER_4X6' | 'STOCK_4X6' | 'PAPER_7X4.75' | 'PAPER_LETTER'; llave?: string }, env: Env = process.env): Promise<Etiqueta> {
  if (typeof p.paqueteria !== 'string' || !PAQUETERIA.test(p.paqueteria)) throw new Error('Envia: la paquetería va en minúsculas como la nombra Envia (dhl, fedex, estafeta…).')
  if (typeof p.servicio !== 'string' || !/^[A-Za-z0-9_.-]{1,60}$/.test(p.servicio)) throw new Error('Envia: el servicio va como lo devolvió cotizar (por ejemplo ground o express).')
  const formato = p.formato ?? 'PDF'
  const tamano = p.tamano ?? 'STOCK_4X6'
  if (!['PDF', 'PNG', 'ZPL', 'ZPLII', 'EPL'].includes(formato)) throw new Error('Envia: el formato va como PDF, PNG, ZPL, ZPLII o EPL (en mayúsculas).')
  if (!['PAPER_4X6', 'STOCK_4X6', 'PAPER_7X4.75', 'PAPER_LETTER'].includes(tamano)) throw new Error('Envia: el tamaño va como PAPER_4X6, STOCK_4X6, PAPER_7X4.75 o PAPER_LETTER.')
  if (p.llave !== undefined && !/^[A-Za-z0-9_.:-]{1,100}$/.test(p.llave)) throw new Error('Envia: la llave va sin espacios y con 1 a 100 caracteres.')
  const cuerpo = { origin: direccion(p.origen, 'origen', true), destination: direccion(p.destino, 'destino', true), packages: paquetes(p.paquetes), shipment: { type: 1, carrier: p.paqueteria, service: p.servicio }, settings: { printFormat: formato, printSize: tamano } }
  const c = configEnvia(env)
  const k = p.llave ? `${c.url}|${p.llave}` : ''
  const antes = k && compradas.get(k)
  if (antes) return antes
  const [g] = await llamar<GuiaEnvia[]>('/ship/generate/', cuerpo, env)
  if (!g?.trackingNumber || !g.label) throw new Error('Envia no devolvió el número de guía o la etiqueta. Revisa en tu panel si se creó antes de reintentar.')
  const r: Etiqueta = { guia: g.trackingNumber, paqueteria: g.carrier, servicio: g.service, etiqueta: g.label, seguimiento: g.trackUrl ?? null, guias: (g.packages ?? []).map((x) => x.trackingNumber).filter((x): x is string => !!x), precio: g.totalPrice, moneda: g.currency, pruebas: !c.produccion }
  if (k) {
    compradas.set(k, r)
    if (compradas.size > 10_000) compradas.delete(compradas.keys().next().value as string)
  }
  return r
}

export interface Seguimiento {
  guia: string
  paqueteria: string
  /** Created, Picked up, In transit, Delivered… (como lo dice Envia). */
  estado: string
  entregaEstimada: string | null
  entregadoEl: string | null
  seguimiento: string | null
  /** Los avisos de la paquetería, del más antiguo al más nuevo (vacío hasta que escanean el paquete). */
  eventos: { fecha?: string; lugar?: string; descripcion?: string }[]
}
interface RastreoEnvia { trackingNumber: string; carrier: string; status: string; estimatedDelivery?: string | null; deliveredAt?: string | null; trackUrl?: string; eventHistory?: { date?: string; location?: string; description?: string; event?: string }[] }

/** Cómo van uno o más envíos, solo con sus números de guía. */
export async function rastrear(guias: string[], env: Env = process.env): Promise<Seguimiento[]> {
  if (!Array.isArray(guias) || !guias.length || guias.length > 50 || guias.some((g) => typeof g !== 'string' || !/^[A-Za-z0-9-]{4,40}$/.test(g))) throw new Error('Envia: di entre 1 y 50 números de guía (letras, números y guiones).')
  const d = await llamar<RastreoEnvia[]>('/ship/generaltrack/', { trackingNumbers: guias }, env)
  return (Array.isArray(d) ? d : []).map((x) => ({ guia: x.trackingNumber, paqueteria: x.carrier, estado: x.status, entregaEstimada: x.estimatedDelivery ?? null, entregadoEl: x.deliveredAt ?? null, seguimiento: x.trackUrl ?? null, eventos: (x.eventHistory ?? []).map((e) => ({ fecha: e.date, lugar: e.location, descripcion: [e.event, e.description].filter((x) => x && x.trim()).join(' — ') || undefined })) }))
}
