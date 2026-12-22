/**
 * Notas fiscales de servicio (NFS-e) con NFE.io (Brasil): emitir la nota de un servicio vendido, consultar si la
 * municipalidad la aprobó y bajar el PDF. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app:
 * la clave nunca debe llegar al navegador.
 * Documentación: https://nfe.io/docs/documentacao/nota-fiscal-servico-eletronica/primeiros-passos ·
 * https://nfe.io/docs/webhooks/catalogo-saida-nfse/
 *
 *   const n = await emitirNotaServicio({ codigoServicio: '2690', descripcion: 'Soporte técnico de enero', monto: 100000,
 *     tomador: { documento: '529.982.247-25', nombre: 'Maria Souza', correo: 'maria@correo.com.br' }, referencia: 'pedido-12' })
 *   // la municipalidad la procesa aparte: unos segundos o minutos después
 *   const r = await consultarNota(n.id, { referencia: 'pedido-12', monto: 100000 })   // r.emitida, r.numero, r.pruebas
 *   const pdf = await descargarPdf(n.id)   // bytes del PDF
 *   Avisos: const a = verificarAviso(cuerpoCrudo, req.headers['x-hub-signature'], req.headers['x-hook-id']); if (primeraVez(a.clave)) …
 *
 * Montos: enteros en centavos de real (R$ 1.000,00 = 100000). Los impuestos los calcula NFE.io según el código del
 * servicio de tu municipalidad.
 * Claves en .env: NFEIO_AMBIENTE («pruebas» o «produccion»; obligatoria porque la clave no dice de qué ambiente es: el
 * ambiente se elige en la Inscrição Municipal de tu empresa en app.nfe.io, campo Environment = Development o
 * Production, y este módulo revisa que cada nota venga de ese mismo ambiente), NFEIO_API_KEY (app.nfe.io → Conta →
 * Chaves de acesso; la de «Nota Fiscal»), NFEIO_EMPRESA_ID (el id de tu empresa en app.nfe.io) y
 * NFEIO_WEBHOOK_SECRETO (opcional: el secreto de 32 a 64 letras que pones al crear el webhook).
 * Pruebas gratis en el ambiente Development: NFE.io simula la municipalidad y las notas no valen ante el fisco (si la
 * descripción dice «random error», a veces falla a propósito). Para producción NFE.io pide plan pagado, certificado A1 y
 * que tu ciudad esté atendida (revisado 2026-12-21). Pendiente: NF-e de producto (otra API, no incluida aquí).
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

type Env = Record<string, string | undefined>
const API = 'https://api.nfe.io'
const DONDE = 'app.nfe.io → Conta → Chaves de acesso'

export interface ConfigNfeIo { url: string; produccion: boolean; ambiente: 'Development' | 'Production'; clave: string; empresa: string }
export function configNfeIo(env: Env = process.env): ConfigNfeIo {
  const a = env.NFEIO_AMBIENTE?.trim() ?? ''
  if (a !== 'pruebas' && a !== 'produccion') throw new Error('NFE.io: falta NFEIO_AMBIENTE en .env, o está mal escrito. Va «pruebas» (notas sin valor fiscal) o «produccion» (notas de verdad), sin tildes, y tiene que calzar con el Environment de tu Inscrição Municipal en app.nfe.io.')
  const produccion = a === 'produccion'
  const clave = env.NFEIO_API_KEY?.trim()
  if (!clave) throw new Error(`NFE.io: falta NFEIO_API_KEY en .env (se saca en ${DONDE}; usa la de «Nota Fiscal»).`)
  const empresa = env.NFEIO_EMPRESA_ID?.trim() ?? ''
  if (!/^[A-Za-z0-9]{8,64}$/.test(empresa)) throw new Error('NFE.io: falta NFEIO_EMPRESA_ID en .env, o no se ve bien (es el id de tu empresa en app.nfe.io, letras y números).')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.NFEIO_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : API
  return { url, produccion, ambiente: produccion ? 'Production' : 'Development', clave, empresa }
}

async function llamar(metodo: 'GET' | 'POST', ruta: string, cuerpo: unknown, env: Env): Promise<{ r: Response; j: any; texto: string }> {
  const c = configNfeIo(env)
  const r = await fetch(`${c.url}/v1/companies/${c.empresa}/serviceinvoices${ruta}`, {
    method: metodo,
    headers: { authorization: c.clave, accept: 'application/json', ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const texto = await r.text().catch(() => '')
  let j: any = null
  try {
    j = JSON.parse(texto)
  } catch {}
  if (r.status === 429) throw new Error('NFE.io: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || r.status === 403) throw new Error(`NFE.io no aceptó NFEIO_API_KEY (${r.status}): revisa que esté completa y que sea la de «Nota Fiscal» (${DONDE}).`)
  if (r.status === 404) throw new Error('NFE.io: no encontró esa nota (404). Revisa el id; puede que aún no esté lista.')
  if (r.status === 408) throw new Error('NFE.io tardó demasiado (408). Consulta con consultarPorReferencia antes de reintentar, para no emitir dos veces.')
  if (!r.ok) {
    // errores de formato vienen como { errors: {...} }; las reglas de negocio como texto simple (en inglés)
    const detalle = j?.errors ? JSON.stringify(j.errors) : j?.message ?? (texto || 'sin detalle')
    throw new Error(`NFE.io respondió con un problema (${r.status}): ${String(detalle).slice(0, 300)}`)
  }
  return { r, j, texto }
}

/** CPF o CNPJ: solo números, con sus dígitos verificadores. */
export function documentoValido(doc: string): string {
  const d = String(doc ?? '').replace(/[\s./-]/g, '')
  const dig = (pesos: number[]) => {
    const s = pesos.reduce((a, p, i) => a + Number(d[i]) * p, 0) % 11
    return s < 2 ? 0 : 11 - s
  }
  const ok = /^(\d)\1+$/.test(d)
    ? false
    : /^\d{11}$/.test(d)
      ? dig([10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[9]) && dig([11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[10])
      : /^\d{14}$/.test(d) && dig([5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[12]) && dig([6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[13])
  if (!ok) throw new Error('NFE.io: el CPF (11 números) o CNPJ (14 números) del tomador no es válido. Revísalo.')
  return d
}

const REFERENCIA = /^[A-Za-z0-9_.:#-]{1,100}$/
const idNota = (id: string) => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9]{8,64}$/.test(id)) throw new Error('NFE.io: el id de la nota no tiene el formato esperado.')
  return id
}

export interface NuevaNota {
  /** Código del servicio en tu municipalidad (cityServiceCode). */
  codigoServicio: string
  /** Qué servicio prestaste (sale en la nota). */
  descripcion: string
  /** En centavos de real, entero. */
  monto: number
  /** Quien recibe el servicio. */
  tomador: { documento: string; nombre: string; correo?: string }
  /** Tu número de pedido (externalId): NFE.io no emite dos notas con el mismo. */
  referencia: string
}
/** Manda la nota a emitir. La municipalidad la procesa aparte: revisa con consultarNota o espera el aviso. */
export async function emitirNotaServicio(p: NuevaNota, env: Env = process.env): Promise<{ id: string; estado: string; pruebas: boolean }> {
  if (typeof p.codigoServicio !== 'string' || !/^[\w.-]{1,20}$/.test(p.codigoServicio)) throw new Error('NFE.io: el código del servicio (cityServiceCode) va sin espacios, como 2690 o 01.07.')
  if (typeof p.descripcion !== 'string' || !p.descripcion.trim() || p.descripcion.length > 2000) throw new Error('NFE.io: la nota necesita una descripción del servicio (hasta 2000 caracteres).')
  if (!Number.isSafeInteger(p.monto) || p.monto <= 0) throw new Error('NFE.io: el monto va entero y en centavos de real (R$ 1.000,00 = 100000), mayor que cero.')
  if (typeof p.referencia !== 'string' || !REFERENCIA.test(p.referencia)) throw new Error('NFE.io: la referencia va sin espacios (letras, números, guiones), hasta 100 caracteres.')
  const t = p.tomador
  if (!t || typeof t.nombre !== 'string' || !t.nombre.trim() || t.nombre.length > 115) throw new Error('NFE.io: el tomador necesita nombre (hasta 115 caracteres).')
  if (t.correo !== undefined && (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(t.correo) || t.correo.length > 254)) throw new Error('NFE.io: revisa el correo del tomador.')
  const c = configNfeIo(env)
  const { r, j } = await llamar('POST', '', {
    cityServiceCode: p.codigoServicio,
    description: p.descripcion.trim(),
    servicesAmount: p.monto / 100,
    // en la API v1 el documento va como número
    borrower: { federalTaxNumber: Number(documentoValido(t.documento)), name: t.nombre.trim(), ...(t.correo ? { email: t.correo } : {}) },
    externalId: p.referencia,
  }, env)
  const id = typeof j?.id === 'string' ? j.id : (r.headers.get('location') ?? '').split('/').filter(Boolean).at(-1)
  if (!id) throw new Error('NFE.io recibió la nota pero no devolvió su id. Búscala con consultarPorReferencia.')
  if (j?.environment && j.environment !== c.ambiente) throw new Error(`NFE.io: la nota quedó en el ambiente ${j.environment}, no en el de NFEIO_AMBIENTE. Revisa el Environment de tu Inscrição Municipal.`)
  return { id, estado: String(j?.flowStatus ?? 'WaitingSend'), pruebas: !c.produccion }
}

export interface ResultadoNota {
  /** true solo si la municipalidad la aprobó (flowStatus Issued). */
  emitida: boolean
  /** true si falló o fue cancelada (no va a cambiar sola). */
  terminada: boolean
  /** WaitingCalculateTaxes · WaitingSend · WaitingReturn · Issued · IssueFailed · Cancelled · CancelFailed… */
  estado: string
  /** Si falló, por qué (texto de la municipalidad o de NFE.io). */
  mensaje: string | null
  id: string
  /** Número de la NFS-e (0 si no se emitió). */
  numero: number
  referencia: string | null
  /** En centavos. */
  monto: number
  /** true = ambiente Development: la nota no vale ante el fisco. */
  pruebas: boolean
}
export interface Esperado { referencia?: string; monto?: number }
function resultado(n: any, env: Env, esperado: Esperado): ResultadoNota {
  const c = configNfeIo(env)
  if (!n || typeof n !== 'object' || typeof n.id !== 'string') throw new Error('NFE.io respondió algo inesperado al consultar la nota.')
  // una nota de prueba no puede pasar por una de verdad (ni al revés)
  if (n.environment !== c.ambiente) throw new Error(`NFE.io: la nota es del ambiente «${String(n.environment)}», no del de NFEIO_AMBIENTE (${c.ambiente}). No la uses.`)
  const estado = String(n.flowStatus ?? '')
  const r: ResultadoNota = {
    emitida: estado === 'Issued',
    terminada: ['Issued', 'IssueFailed', 'Cancelled', 'CancelFailed'].includes(estado),
    estado,
    mensaje: typeof n.flowMessage === 'string' && n.flowMessage ? n.flowMessage : null,
    id: n.id,
    numero: Number(n.number) || 0,
    referencia: typeof n.externalId === 'string' ? n.externalId : null,
    monto: Math.round(Number(n.servicesAmount) * 100),
    pruebas: n.environment === 'Development',
  }
  if (esperado.referencia !== undefined && r.referencia !== esperado.referencia) throw new Error(`NFE.io: la nota es de otra referencia (${r.referencia}), no de ${esperado.referencia}.`)
  if (esperado.monto !== undefined && r.monto !== esperado.monto) throw new Error(`NFE.io: el monto de la nota (${r.monto} centavos) no es el esperado (${esperado.monto}).`)
  return r
}
/** Consulta la nota por su id en NFE.io. Revisa que sea del ambiente de NFEIO_AMBIENTE. */
export async function consultarNota(id: string, esperado: Esperado = {}, env: Env = process.env): Promise<ResultadoNota> {
  const { j } = await llamar('GET', `/${idNota(id)}`, undefined, env)
  return resultado(j, env, esperado)
}
/** Consulta la nota por tu referencia (externalId): sirve si no alcanzaste a guardar el id. */
export async function consultarPorReferencia(referencia: string, env: Env = process.env): Promise<ResultadoNota> {
  if (typeof referencia !== 'string' || !REFERENCIA.test(referencia)) throw new Error('NFE.io: la referencia va sin espacios (letras, números, guiones), hasta 100 caracteres.')
  const { j } = await llamar('GET', `/external/${encodeURIComponent(referencia)}`, undefined, env)
  return resultado(j, env, { referencia })
}
/** El PDF de una nota emitida (bytes). Antes de emitirse puede responder 404. */
export async function descargarPdf(id: string, env: Env = process.env): Promise<Uint8Array> {
  const c = configNfeIo(env)
  const r = await fetch(`${c.url}/v1/companies/${c.empresa}/serviceinvoices/${idNota(id)}/pdf`, { headers: { authorization: c.clave }, signal: AbortSignal.timeout(15_000) })
  if (r.status === 401 || r.status === 403) throw new Error(`NFE.io no aceptó NFEIO_API_KEY (${r.status}) (${DONDE}).`)
  if (r.status === 404) throw new Error('NFE.io: el PDF todavía no está (404). Espera a que la nota quede emitida.')
  if (!r.ok) throw new Error(`NFE.io no entregó el PDF (${r.status}).`)
  const b = new Uint8Array(await r.arrayBuffer())
  if (b.length > 20_000_000 || Buffer.from(b.subarray(0, 4)).toString('latin1') !== '%PDF') throw new Error('NFE.io no devolvió un PDF.')
  return b
}

const huella = (x: Buffer) => createHash('sha256').update(x).digest()
/**
 * Revisa la firma de un aviso: HMAC-SHA1 del cuerpo crudo con NFEIO_WEBHOOK_SECRETO, en hexadecimal, como «sha1=<HEX>»
 * en la cabecera x-hub-signature (comparada en tiempo constante, sin importar mayúsculas). Lanza error si no calza.
 */
export function revisarFirma(crudo: string | Uint8Array, firma: string | string[] | null | undefined, env: Env = process.env): void {
  const secreto = env.NFEIO_WEBHOOK_SECRETO?.trim() ?? ''
  if (!secreto) throw new Error('NFE.io: falta NFEIO_WEBHOOK_SECRETO en .env (el secreto que pusiste al crear el webhook).')
  if (secreto.length < 32 || secreto.length > 64) throw new Error('NFE.io: NFEIO_WEBHOOK_SECRETO tiene de 32 a 64 caracteres (así lo pide NFE.io).')
  const cuerpo = typeof crudo === 'string' ? Buffer.from(crudo, 'utf8') : Buffer.from(crudo)
  // formato «sha1=<HEX>»; el hexadecimal se compara sin importar mayúsculas
  const esperada = Buffer.from(`SHA1=${createHmac('sha1', secreto).update(cuerpo).digest('hex')}`.toUpperCase())
  const recibida = Buffer.from(String((Array.isArray(firma) ? firma[0] : firma) ?? '').trim().toUpperCase())
  if (!timingSafeEqual(huella(recibida), huella(esperada))) throw new Error('NFE.io: la firma del aviso no calza (revisa NFEIO_WEBHOOK_SECRETO y que uses el cuerpo crudo).')
}

export interface Aviso {
  /** issued_successfully · issued_error · issued_failed · cancelled_successfully… */
  accion: string
  nota: ResultadoNota
  /**
   * acción + id de la nota (sale del cuerpo firmado): el mismo aviso puede llegar más de una vez. No se usa X-Hook-Id
   * porque esa cabecera no va firmada: con ella, un aviso firmado reenviado con otro X-Hook-Id parecería nuevo.
   */
  clave: string
}
/** Revisa la firma y el ambiente del aviso y devuelve la nota. Si algo falla, lanza error: responde 401 y no hagas nada. */
export function verificarAviso(crudo: string | Uint8Array, firma: string | string[] | null | undefined, idAviso?: string | string[] | null, env: Env = process.env): Aviso {
  revisarFirma(crudo, firma, env)
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (texto.length > 2_000_000) throw new Error('NFE.io: el aviso es demasiado grande.')
  let e: { action?: unknown; payload?: unknown }
  try {
    e = JSON.parse(texto)
  } catch {
    throw new Error('NFE.io: el aviso no es JSON.')
  }
  if (!e || typeof e.action !== 'string' || !e.payload) throw new Error('NFE.io: el aviso no tiene la forma esperada (action y payload).')
  const nota = resultado(e.payload, env, {})
  void idAviso
  return { accion: e.action, nota, clave: `${e.action}:${nota.id}` }
}

/**
 * NFE.io entrega cada aviso «al menos una vez». primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
