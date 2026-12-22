/**
 * Boletas y facturas electrónicas con OpenFactura (Haulmer, Chile). Lo agregó Puzel desde la Tienda de conexiones.
 * Documentación oficial: https://docsapi-openfactura.haulmer.com/ · Va en el servidor de tu app.
 *
 *   import { emitirBoleta, estadoDocumento } from './conexiones/openfactura.ts'
 *   const b = await emitirBoleta({ items: [{ nombre: 'Polera', cantidad: 1, precio: 14990 }], llave: 'pedido-12' })   // b.folio, b.token
 *   const e = await estadoDocumento(b.token)   // 'Aceptado' | 'Pendiente' | 'Rechazado' | 'Aceptado con Reparo'
 *
 * En simple: en Chile, cada venta necesita una boleta (a personas) o factura (a empresas) «electrónica», que se informa
 * al SII (Servicio de Impuestos Internos, el que cobra los impuestos). Para emitirlas de verdad, tu empresa tiene que
 * estar autorizada en el SII como emisor electrónico, tener un CERTIFICADO DIGITAL (una firma electrónica a nombre de
 * una persona, que se compra a un proveedor autorizado) y FOLIOS (los números de documento que el SII te asigna, en un
 * archivo llamado CAF). OpenFactura se encarga de timbrar y enviar al SII con eso, una vez que lo cargas en tu cuenta.
 *
 * Pruebas: sin claves en .env usa el AMBIENTE DE DESARROLLO (dev-api.haulmer.com) con la API key PÚBLICA de prueba de la
 * empresa «Haulmer» que OpenFactura publica en su documentación. Emite con folios simulados: el timbre no vale ante el
 * SII y no se cobra nada. Para emitir de verdad: OPENFACTURA_AMBIENTE=produccion y OPENFACTURA_API_KEY de tu cuenta
 * OpenFactura (servicio contratado, con tu certificado y folios cargados).
 * Los datos del emisor (RUT, razón social, giro, dirección) se toman de tu cuenta (GET /v2/dte/organization).
 * Límites (revisado 2026-12-21): 3 llamadas por segundo y 100 por minuto; al pasarse responde 429.
 * Montos en pesos chilenos, enteros. Boleta: precios CON IVA. Factura: precios NETOS (se suma el 19 % de IVA).
 */

/** API key PÚBLICA del ambiente de desarrollo (empresa de prueba «Haulmer»), publicada en docsapi-openfactura.haulmer.com. */
const DESARROLLO = { clave: '928e15a2d14d4a6292345f04960f4bd3', url: 'https://dev-api.haulmer.com' }
const PRODUCCION = 'https://api.haulmer.com'
type Env = Record<string, string | undefined>

export interface ConfigOpenFactura { clave: string; url: string; produccion: boolean }
export function configOpenFactura(env: Env = process.env): ConfigOpenFactura {
  const ambiente = env.OPENFACTURA_AMBIENTE?.trim() ?? ''
  // un valor mal escrito («producción», «prod») no puede caer en silencio al ambiente de desarrollo: las boletas no valdrían
  if (ambiente && ambiente !== 'desarrollo' && ambiente !== 'produccion') throw new Error('OpenFactura: OPENFACTURA_AMBIENTE va como «desarrollo» (pruebas) o «produccion» (emitir de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const clave = env.OPENFACTURA_API_KEY?.trim()
  if (produccion && !clave) throw new Error('OpenFactura: para emitir de verdad falta OPENFACTURA_API_KEY en .env (la de tu cuenta en openfactura.cl).')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.OPENFACTURA_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : DESARROLLO.url
  return { clave: produccion ? clave! : clave || DESARROLLO.clave, url, produccion }
}

class ErrorOF extends Error {
  codigo?: string
  token?: string
  constructor(msg: string, codigo?: string, token?: string) {
    super(msg)
    this.codigo = codigo
    this.token = token
  }
}

async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env, llave?: string): Promise<T> {
  const c = configOpenFactura(env)
  const r = await fetch(`${c.url}/v2/dte${ruta}`, {
    method: metodo,
    headers: { apikey: c.clave, 'content-type': 'application/json', ...(llave ? { 'Idempotency-Key': llave } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(30_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { message?: string; error?: { message?: string; code?: string; token?: string; details?: { field?: string; issue?: string }[] } }) | null
  if (r.status === 429) throw new ErrorOF('OpenFactura: llegaste al límite (3 llamadas por segundo, 100 por minuto). Espera unos segundos y vuelve a intentar.')
  if (r.status === 401 || r.status === 403 || (j?.message && /subscription key|authentication credentials/i.test(j.message))) throw new ErrorOF('OpenFactura no reconoce la clave: revisa OPENFACTURA_API_KEY en .env.')
  if (j?.error) {
    const e = j.error
    const det = (e.details ?? []).map((d) => `${d.field}: ${d.issue}`).join('; ')
    throw new ErrorOF(`OpenFactura rechazó el documento (${e.code ?? r.status}): ${e.message ?? ''}${det ? ` — ${det}` : ''}`, e.code, e.token)
  }
  if (!r.ok || !j) throw new ErrorOF(`OpenFactura respondió con un problema (${r.status}): ${j?.message ?? 'respuesta inesperada'}`)
  return j
}

interface Organizacion { rut: string; razonSocial: string; direccion: string; comuna: string; cdgSIISucur?: string; glosaDescriptiva?: string; actividades?: { giro?: string; codigoActividadEconomica?: string; actividadPrincipal?: boolean }[] }
const emisores = new Map<string, { hasta: number; o: Organizacion }>()
/** Los datos de tu empresa en OpenFactura (se recuerdan una hora). */
export async function datosEmisor(env: Env = process.env): Promise<Organizacion> {
  const c = configOpenFactura(env)
  const k = `${c.url}|${c.clave.slice(-6)}`
  const g = emisores.get(k)
  if (g && g.hasta > Date.now()) return g.o
  const o = await llamar<Organizacion>('GET', '/organization', undefined, env)
  if (!o.rut || !o.razonSocial) throw new ErrorOF('OpenFactura: tu cuenta no tiene los datos de la empresa (RUT y razón social). Complétalos en openfactura.cl.')
  emisores.set(k, { hasta: Date.now() + 3_600_000, o })
  return o
}

/** Revisa un RUT chileno con su dígito verificador (módulo 11). Acepta 12.345.678-5 o 12345678-5; devuelve 12345678-5. */
export function rutValido(rut: string): string | null {
  const m = /^(\d{1,3}(?:\.?\d{3}){0,2})-([\dkK])$/.exec((rut ?? '').trim())
  if (!m) return null
  const num = m[1]!.replace(/\./g, '')
  let suma = 0
  let mult = 2
  for (let i = num.length - 1; i >= 0; i--) {
    suma += Number(num[i]) * mult
    mult = mult === 7 ? 2 : mult + 1
  }
  const dv = 11 - (suma % 11)
  const esperado = dv === 11 ? '0' : dv === 10 ? 'K' : String(dv)
  return esperado === m[2]!.toUpperCase() ? `${num}-${esperado}` : null
}

export interface Item { nombre: string; cantidad: number; precio: number; exento?: boolean }
const hoyChile = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
function detalle(items: Item[]) {
  if (!Array.isArray(items) || !items.length || items.length > 60) throw new Error('OpenFactura: el documento necesita entre 1 y 60 ítems.')
  return items.map((x, i) => {
    // NmbItem: 80 caracteres como máximo en el formato del SII
    if (!x.nombre?.trim() || x.nombre.trim().length > 80) throw new Error(`OpenFactura: el ítem ${i + 1} necesita nombre (80 caracteres como máximo).`)
    if (!Number.isInteger(x.cantidad) || x.cantidad <= 0) throw new Error(`OpenFactura: la cantidad del ítem ${i + 1} va entera y mayor que cero.`)
    if (!Number.isInteger(x.precio) || x.precio <= 0) throw new Error(`OpenFactura: el precio del ítem ${i + 1} va en pesos, entero (sin decimales) y mayor que cero.`)
    return { NroLinDet: i + 1, NmbItem: x.nombre.trim(), QtyItem: x.cantidad, PrcItem: x.precio, MontoItem: x.cantidad * x.precio, ...(x.exento ? { IndExe: 1 } : {}) }
  })
}
function revisarLlave(llave: string) {
  if (!/^[A-Za-z0-9_.:-]{1,64}$/.test(llave ?? '')) throw new Error('OpenFactura: la llave (tu número de pedido) es obligatoria, sin espacios y de 64 caracteres como máximo: evita emitir dos veces lo mismo.')
}
export interface Emitido { token: string; folio: number; repetido: boolean; aviso?: string }
async function emitir(dte: unknown, llave: string, correo: string | undefined, env: Env): Promise<Emitido> {
  if (correo !== undefined && !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(correo)) throw new Error('OpenFactura: el correo no es válido.')
  try {
    const r = await llamar<{ TOKEN?: string; FOLIO?: number; WARNING?: string }>('POST', '/document', { response: ['FOLIO'], dte, ...(correo ? { sendEmail: { to: correo } } : {}) }, env, llave)
    if (!r.TOKEN) throw new ErrorOF('OpenFactura: la respuesta no trajo el token del documento.')
    return { token: r.TOKEN, folio: Number(r.FOLIO), repetido: false, ...(r.WARNING ? { aviso: String(r.WARNING) } : {}) }
  } catch (e) {
    // OF-06: esa llave ya se usó (24 horas) → es el mismo documento; OpenFactura devuelve su token
    if (e instanceof ErrorOF && e.codigo === 'OF-06' && e.token) return { token: e.token, folio: 0, repetido: true }
    throw e
  }
}

/**
 * Boleta electrónica (a personas). `precio` CON IVA. `llave` = tu número de pedido (Idempotency-Key): si reintentas
 * con la misma llave dentro de 24 horas, no se emite dos veces. Con todos los ítems exentos sale boleta exenta (41).
 */
export async function emitirBoleta(b: { items: Item[]; llave: string; correo?: string }, env: Env = process.env): Promise<Emitido> {
  revisarLlave(b.llave)
  const Detalle = detalle(b.items)
  const afecto = Detalle.filter((d) => !('IndExe' in d)).reduce((a, d) => a + d.MontoItem, 0)
  const exento = Detalle.filter((d) => 'IndExe' in d).reduce((a, d) => a + d.MontoItem, 0)
  const total = afecto + exento
  const neto = Math.round(afecto / 1.19)
  const e = await datosEmisor(env)
  const act = e.actividades?.find((a) => a.actividadPrincipal) ?? e.actividades?.[0]
  return emitir({
    Encabezado: {
      IdDoc: { TipoDTE: afecto ? 39 : 41, Folio: 0, FchEmis: hoyChile(), IndServicio: 3 },
      Emisor: { RUTEmisor: e.rut, RznSocEmisor: e.razonSocial, GiroEmisor: act?.giro ?? e.glosaDescriptiva ?? '', ...(e.cdgSIISucur ? { CdgSIISucur: e.cdgSIISucur } : {}), DirOrigen: e.direccion, CmnaOrigen: e.comuna },
      // 66666666-6 = consumidor final (así lo usan los ejemplos de boleta de OpenFactura)
      Receptor: { RUTRecep: '66666666-6' },
      Totales: { ...(afecto ? { MntNeto: neto, IVA: afecto - neto } : {}), ...(exento ? { MntExe: exento } : {}), MntTotal: total, TotalPeriodo: total, VlrPagar: total },
    },
    Detalle,
  }, b.llave, b.correo, env)
}

export interface Receptor { rut: string; razonSocial: string; giro: string; direccion: string; comuna: string; contacto?: string }
/** Factura electrónica (a empresas, tipo 33). `precio` NETO (sin IVA): se suma el 19 %. Pide los datos de la empresa que compra. */
export async function emitirFactura(f: { receptor: Receptor; items: Item[]; llave: string; correo?: string }, env: Env = process.env): Promise<Emitido> {
  revisarLlave(f.llave)
  const r = f.receptor
  const rut = rutValido(r?.rut)
  if (!rut) throw new Error('OpenFactura: el RUT de la empresa que compra no es válido (revisa el dígito verificador).')
  // largos máximos del formato de documentos del SII
  for (const [k, v, max] of [['razón social', r.razonSocial, 100], ['giro', r.giro, 40], ['dirección', r.direccion, 70], ['comuna', r.comuna, 20]] as const) if (!v?.trim() || v.trim().length > max) throw new Error(`OpenFactura: falta la ${k} de la empresa que compra (${max} caracteres como máximo).`)
  const Detalle = detalle(f.items)
  const neto = Detalle.filter((d) => !('IndExe' in d)).reduce((a, d) => a + d.MontoItem, 0)
  const exento = Detalle.filter((d) => 'IndExe' in d).reduce((a, d) => a + d.MontoItem, 0)
  const iva = Math.round(neto * 0.19)
  const e = await datosEmisor(env)
  const act = e.actividades?.find((a) => a.actividadPrincipal) ?? e.actividades?.[0]
  if (!act?.codigoActividadEconomica) throw new ErrorOF('OpenFactura: tu cuenta no tiene la actividad económica (código del SII). Complétala en openfactura.cl.')
  return emitir({
    Encabezado: {
      IdDoc: { TipoDTE: 33, Folio: 0, FchEmis: hoyChile() },
      Emisor: { RUTEmisor: e.rut, RznSoc: e.razonSocial, GiroEmis: act.giro ?? e.glosaDescriptiva ?? '', Acteco: Number(act.codigoActividadEconomica), DirOrigen: e.direccion, CmnaOrigen: e.comuna, ...(e.cdgSIISucur ? { CdgSIISucur: e.cdgSIISucur } : {}) },
      Receptor: { RUTRecep: rut, RznSocRecep: r.razonSocial.trim(), GiroRecep: r.giro.trim(), DirRecep: r.direccion.trim(), CmnaRecep: r.comuna.trim(), ...(r.contacto ? { Contacto: r.contacto.slice(0, 80) } : {}) },
      Totales: { ...(neto ? { MntNeto: neto, TasaIVA: 19, IVA: iva } : {}), ...(exento ? { MntExe: exento } : {}), MntTotal: neto + iva + exento },
    },
    Detalle,
  }, f.llave, f.correo, env)
}

const tokenValido = (token: string) => {
  if (!/^[a-f0-9]{64}$/.test(token ?? '')) throw new Error('OpenFactura: el token del documento no tiene el formato esperado.')
  return token
}
/** Cómo va el documento ante el SII: «Aceptado», «Pendiente», «Rechazado» o «Aceptado con Reparo». */
export async function estadoDocumento(token: string, env: Env = process.env): Promise<string> {
  const j = await llamar<{ estado?: string; status?: string }>('GET', `/document/${tokenValido(token)}/status`, undefined, env)
  const e = j.estado ?? j.status
  if (!e) throw new ErrorOF('OpenFactura: la respuesta no trajo el estado.')
  return e
}
/** El PDF del documento, en base64 (para guardarlo o mandarlo por correo). */
export async function pdfDocumento(token: string, env: Env = process.env): Promise<string> {
  const j = await llamar<{ pdf?: string }>('GET', `/document/${tokenValido(token)}/pdf`, undefined, env)
  if (!j.pdf) throw new ErrorOF('OpenFactura: la respuesta no trajo el PDF.')
  return j.pdf
}
