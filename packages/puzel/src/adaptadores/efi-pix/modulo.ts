/**
 * Cobros Pix con Efí Bank (antes Gerencianet), API Pix: crear un cobro con QR y monto, saber si ya te pagaron y recibir
 * el aviso. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: las credenciales y el
 * certificado nunca deben llegar al navegador.
 * Documentación: https://dev.efipay.com.br/docs/api-pix/credenciais · https://dev.efipay.com.br/docs/api-pix/cobrancas-imediatas ·
 * https://dev.efipay.com.br/docs/api-pix/webhooks
 *
 *   const c = await crearCobroPix({ monto: 4990, mensaje: 'Pedido 12' })   // c.copiaYPega (el «Pix copia e cola», también para dibujar el QR) y c.txid
 *   … guarda c.txid con tu pedido …
 *   const r = await consultarCobro(c.txid, { monto: 4990 })                 // r.pagado
 *   Avisos: Efí llama a tu URL; ahí const a = verificarAviso(cuerpoCrudo, valorDe(req.url, 'hmac')) y, por cada a.pagos:
 *     const r = await consultarCobro(p.txid, { monto }); if (r.pagado && primeraVez(r.clave)) entregar()
 *   (r.clave sale de Efí; la clave del aviso la puede inventar cualquiera que mande un aviso falso).
 *
 * Montos: enteros en centavos de real (R$ 49,90 = 4990).
 * Claves en .env: EFI_AMBIENTE («homologacion» para probar o «produccion»; obligatoria porque las credenciales no dicen
 * de qué ambiente son), EFI_CLIENT_ID y EFI_CLIENT_SECRET (tu cuenta Efí → API → Aplicações → tu aplicación; hay un par
 * para Produção y otro para Homologação), EFI_CERTIFICADO (la ruta del archivo .p12 o .pem), EFI_CERTIFICADO_CLAVE
 * (opcional, solo si tu .p12 tiene contraseña), EFI_CHAVE_PIX (tu clave Pix de la cuenta Efí) y EFI_AVISO_HMAC
 * (opcional: un texto al azar que va en la dirección del aviso para reconocerlo).
 *
 * El certificado, en simple: Efí exige un archivo de seguridad en cada llamada (también en pruebas). Se baja así:
 *   1. Entra a tu cuenta Efí y abre «API» (abajo en el menú de la izquierda) → «Meus Certificados».
 *   2. Elige el ambiente (Homologação para probar, Produção para cobrar de verdad) y toca «Novo Certificado».
 *   3. Ponle un nombre, confirma y descárgalo de inmediato: Efí no deja bajarlo de nuevo (si lo pierdes, creas otro).
 *   4. Guárdalo FUERA de la carpeta pública de tu app (por ejemplo en una carpeta «certificados» que no subas a GitHub)
 *      y pon su ruta en EFI_CERTIFICADO, por ejemplo EFI_CERTIFICADO=./certificados/homologacion.p12.
 *   Node lee el .p12 tal cual. Si solo tienes .pem, debe traer el certificado y la llave juntos (openssl pkcs12 … -nodes).
 *
 * Homologación gratis (https://pix-h.api.efipay.com.br): los cobros de R$ 0,01 a R$ 10,00 se confirman solos y mandan
 * aviso; los de más de R$ 10,00 quedan activos sin aviso. Tarifa por Pix recibido según tu plan (sin confirmar; revisado
 * 2026-12-21). Los avisos de verdad llegan por mTLS: tu servidor tiene que pedir el certificado público de Efí (ver la
 * documentación de webhooks); este módulo agrega la revisión del «hmac» de la dirección y la consulta del cobro.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { closeSync, fstatSync, openSync, readFileSync, realpathSync } from 'node:fs'
import { request as pedirHttp } from 'node:http'
import { request as pedirHttps } from 'node:https'
import { extname, resolve } from 'node:path'

type Env = Record<string, string | undefined>
const HOMOLOGACION = 'https://pix-h.api.efipay.com.br'
const PRODUCCION = 'https://pix.api.efipay.com.br'
const DONDE = 'tu cuenta Efí → API → Aplicações'

export interface ConfigEfi { url: string; produccion: boolean; clienteId: string; secreto: string; chave: string }
export function configEfi(env: Env = process.env): ConfigEfi {
  const ambiente = env.EFI_AMBIENTE?.trim() ?? ''
  // las credenciales no dicen de qué ambiente son: sin ambiente explícito, error (nunca se adivina)
  if (ambiente !== 'homologacion' && ambiente !== 'produccion') throw new Error('Efí: falta EFI_AMBIENTE en .env, o está mal escrito. Va «homologacion» (pruebas) o «produccion» (cobrar de verdad), sin tildes.')
  const produccion = ambiente === 'produccion'
  const donde = `${DONDE}, credenciales de ${produccion ? 'Produção' : 'Homologação'}`
  const clienteId = env.EFI_CLIENT_ID?.trim()
  const secreto = env.EFI_CLIENT_SECRET?.trim()
  if (!clienteId) throw new Error(`Efí: falta EFI_CLIENT_ID en .env (${donde}).`)
  if (!secreto) throw new Error(`Efí: falta EFI_CLIENT_SECRET en .env (${donde}).`)
  const chave = env.EFI_CHAVE_PIX?.trim() ?? ''
  if (!chave || chave.length > 77 || /[\s/?#]/.test(chave)) throw new Error('Efí: falta EFI_CHAVE_PIX en .env (tu clave Pix registrada en la cuenta Efí: correo, celular, CPF/CNPJ o clave aleatoria).')
  // para probar con un servidor de mentira: solo en este computador y nunca en producción
  const local = env.EFI_URL?.trim()
  const url = !produccion && local && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(local) ? local : produccion ? PRODUCCION : HOMOLOGACION
  return { url, produccion, clienteId, secreto, chave }
}

/** Lee el certificado de EFI_CERTIFICADO y arma las opciones de TLS (pfx para .p12, cert+key para .pem). */
export function opcionesTls(env: Env = process.env): { pfx: Buffer; passphrase: string } | { cert: Buffer; key: Buffer; passphrase?: string } {
  const ruta = env.EFI_CERTIFICADO?.trim()
  if (!ruta) throw new Error('Efí: falta EFI_CERTIFICADO en .env: la ruta del certificado .p12 que bajaste en «API → Meus Certificados».')
  const ext = extname(ruta).toLowerCase()
  if (!['.p12', '.pfx', '.pem'].includes(ext)) throw new Error('Efí: EFI_CERTIFICADO tiene que ser un archivo .p12 (el que da Efí) o .pem.')
  // Puede ser un enlace simbólico (p. ej. a la carpeta donde guardas los certificados): se sigue hasta el archivo final,
  // y ese archivo se vuelve a revisar (extensión y tamaño). Los errores nunca muestran la ruta.
  let archivo: string
  try {
    archivo = realpathSync(resolve(ruta))
  } catch {
    throw new Error('Efí: no encuentro el archivo de EFI_CERTIFICADO. Revisa la ruta (relativa a la carpeta donde arranca tu servidor).')
  }
  const extFinal = extname(archivo).toLowerCase()
  if (!['.p12', '.pfx', '.pem'].includes(extFinal)) throw new Error('Efí: EFI_CERTIFICADO apunta (por un enlace) a un archivo que no es .p12, .pfx o .pem; pon la ruta del certificado mismo.')
  let datos: Buffer
  let fd: number | undefined
  try {
    fd = openSync(archivo, 'r')
    const st = fstatSync(fd)
    if (!st.isFile() || st.size === 0 || st.size > 100_000) throw new Error('no-valido')
    datos = readFileSync(fd)
  } catch (e) {
    if ((e as Error).message === 'no-valido') throw new Error('Efí: EFI_CERTIFICADO no es un certificado válido (tiene que ser el archivo .p12 o .pem que bajaste de Efí).')
    throw new Error('Efí: no pude leer el archivo de EFI_CERTIFICADO. Revisa la ruta y que tu servidor tenga permiso para leerlo.')
  } finally {
    if (fd !== undefined) closeSync(fd)
  }
  if (datos.length === 0 || datos.length > 100_000) throw new Error('Efí: EFI_CERTIFICADO no es un certificado válido (tiene que ser el archivo .p12 o .pem que bajaste de Efí).')
  const clave = env.EFI_CERTIFICADO_CLAVE ?? ''
  if (extFinal !== '.pem') return { pfx: datos, passphrase: clave }
  const texto = datos.toString('utf8')
  if (!/-----BEGIN CERTIFICATE-----/.test(texto) || !/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(texto)) throw new Error('Efí: el .pem de EFI_CERTIFICADO tiene que traer el certificado y la llave privada juntos (conviértelo con openssl pkcs12 … -nodes, o usa el .p12 directo).')
  return { cert: datos, key: datos, ...(clave ? { passphrase: clave } : {}) }
}

interface Respuesta { status: number; j: any }
/** Una llamada con certificado (mTLS). Contra el servidor de mentira local va sin TLS. */
function llamadaTls(metodo: string, url: string, cabeceras: Record<string, string>, cuerpo: string | undefined, env: Env): Promise<Respuesta> {
  const tls = opcionesTls(env)
  const u = new URL(url)
  const local = u.protocol === 'http:'
  return new Promise((ok, mal) => {
    const opciones = { method: metodo, headers: { accept: 'application/json', ...cabeceras, ...(cuerpo ? { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(cuerpo)) } : {}) }, signal: AbortSignal.timeout(15_000) }
    const alResponder = (r: import('node:http').IncomingMessage) => {
      const partes: Buffer[] = []
      let largo = 0
      r.on('data', (c: Buffer) => {
        largo += c.length
        if (largo > 1_000_000) r.destroy(new Error('Efí respondió demasiado.'))
        else partes.push(c)
      })
      r.on('end', () => {
        let j: unknown = null
        try {
          j = JSON.parse(Buffer.concat(partes).toString('utf8'))
        } catch {}
        ok({ status: r.statusCode ?? 0, j })
      })
      r.on('error', mal)
    }
    const req = local ? pedirHttp(u, opciones, alResponder) : pedirHttps(u, { ...opciones, ...tls }, alResponder)
    req.on('error', (e: Error & { code?: string }) => {
      const c = e.code ?? ''
      if (/MAC|PKCS12|BAD_DECRYPT|mac verify/i.test(`${c} ${e.message}`)) return mal(new Error('Efí: no pude abrir el certificado (¿tiene contraseña? ponla en EFI_CERTIFICADO_CLAVE).'))
      if (e.name === 'AbortError' || e.name === 'TimeoutError') return mal(new Error('Efí no respondió a tiempo (15 segundos). Intenta de nuevo.'))
      mal(new Error(`Efí: no se pudo conectar (${c || e.name}). Si dice algo de certificado, revisa que EFI_CERTIFICADO sea del mismo ambiente que EFI_AMBIENTE.`))
    })
    if (cuerpo) req.write(cuerpo)
    req.end()
  })
}

/** El token dura una hora: se guarda en memoria hasta un minuto antes de vencer. */
const tokens = new Map<string, { token: string; vence: number }>()
async function token(c: ConfigEfi, env: Env): Promise<string> {
  // el secreto no se guarda: solo su huella, para no reusar un token si cambias las credenciales
  const k = `${c.url}|${c.clienteId}|${createHash('sha256').update(c.secreto).digest('hex')}|${env.EFI_CERTIFICADO ?? ''}`
  const t = tokens.get(k)
  if (t && t.vence > Date.now()) return t.token
  const r = await llamadaTls('POST', `${c.url}/oauth/token`, { authorization: `Basic ${Buffer.from(`${c.clienteId}:${c.secreto}`).toString('base64')}` }, JSON.stringify({ grant_type: 'client_credentials' }), env)
  if (r.status === 429) throw new Error('Efí: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || r.status === 400 || !r.j?.access_token) throw new Error(`Efí no aceptó EFI_CLIENT_ID y EFI_CLIENT_SECRET (${r.status}): revisa que estén completos y que sean del ambiente de EFI_AMBIENTE (${DONDE}).`)
  tokens.set(k, { token: String(r.j.access_token), vence: Date.now() + Math.max(0, (Number(r.j.expires_in) || 3600) - 60) * 1000 })
  return String(r.j.access_token)
}

async function llamar(metodo: 'GET' | 'PUT', ruta: string, cuerpo: unknown, env: Env): Promise<any> {
  const c = configEfi(env)
  const r = await llamadaTls(metodo, `${c.url}${ruta}`, { authorization: `Bearer ${await token(c, env)}` }, cuerpo === undefined ? undefined : JSON.stringify(cuerpo), env)
  if (r.status === 429) throw new Error('Efí: demasiadas llamadas seguidas (429). Espera un momento y vuelve a intentar.')
  if (r.status === 401 || r.status === 403) throw new Error(`Efí no dio permiso (${r.status}): revisa que tu aplicación tenga los permisos de Pix (cob.write, cob.read, webhook.write) en ${DONDE}.`)
  if (r.status === 404 || r.j?.nome === 'cobranca_nao_encontrada') throw new Error('Efí: no encontró ese cobro (404). Revisa el txid; un cobro de homologación no se ve en producción ni al revés.')
  if (r.status < 200 || r.status >= 300 || !r.j || r.j.nome) throw new Error(`Efí respondió con un problema (${r.status}): ${String(r.j?.mensagem ?? r.j?.nome ?? 'respuesta inesperada').slice(0, 300)}`)
  return r.j
}

const TXID = /^[a-zA-Z0-9]{26,35}$/
const txidValido = (t: string) => {
  if (typeof t !== 'string' || !TXID.test(t)) throw new Error('Efí: el txid va con 26 a 35 letras y números, sin guiones (regla del Pix).')
  return t
}
/** Centavos → texto con dos decimales («4990» → «49.90»), como pide el Pix. */
const reales = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`
const aCentavos = (v: unknown) => {
  const s = String(v ?? '')
  if (!/^\d{1,10}\.\d{2}$/.test(s)) return Number.NaN
  return Number(s.replace('.', ''))
}

export interface NuevoCobroPix {
  /** En centavos de real, entero. */
  monto: number
  /** Opcional: tu propio txid (26 a 35 letras y números). Si no, se crea uno al azar; guárdalo con tu pedido. */
  txid?: string
  /** Cuántos segundos se puede pagar. Por defecto 3600 (una hora). */
  expiraEn?: number
  /** Lo que verá la persona al pagar (hasta 140 caracteres). */
  mensaje?: string
  /** Quién paga (opcional). */
  pagador?: { documento: string; nombre: string }
}
export interface CobroPix { txid: string; estado: string; copiaYPega: string; expiraEn: number; pruebas: boolean }
/** Crea un cobro Pix inmediato (PUT /v2/cob/:txid). Con el mismo txid no se crea otro. */
export async function crearCobroPix(p: NuevoCobroPix, env: Env = process.env): Promise<CobroPix> {
  if (!Number.isSafeInteger(p.monto) || p.monto <= 0 || p.monto > 99_999_999_99) throw new Error('Efí: el monto va entero y en centavos de real (R$ 49,90 = 4990), mayor que cero.')
  const txid = p.txid === undefined ? randomBytes(24).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 32).padEnd(32, '0') : txidValido(p.txid)
  const expira = p.expiraEn ?? 3600
  if (!Number.isSafeInteger(expira) || expira < 60 || expira > 31_536_000) throw new Error('Efí: expiraEn va en segundos (de 60 a un año).')
  if (p.mensaje !== undefined && (typeof p.mensaje !== 'string' || p.mensaje.length > 140)) throw new Error('Efí: el mensaje para quien paga tiene hasta 140 caracteres.')
  let devedor: Record<string, string> | undefined
  if (p.pagador) {
    const d = String(p.pagador.documento ?? '').replace(/[\s./-]/g, '')
    if (!/^(\d{11}|\d{14})$/.test(d)) throw new Error('Efí: el documento de quien paga va como CPF (11 números) o CNPJ (14).')
    if (typeof p.pagador.nombre !== 'string' || !p.pagador.nombre.trim() || p.pagador.nombre.length > 200) throw new Error('Efí: falta el nombre de quien paga.')
    devedor = { [d.length === 11 ? 'cpf' : 'cnpj']: d, nome: p.pagador.nombre.trim() }
  }
  const c = configEfi(env)
  const r = await llamar('PUT', `/v2/cob/${txid}`, {
    calendario: { expiracao: expira },
    ...(devedor ? { devedor } : {}),
    valor: { original: reales(p.monto) },
    chave: c.chave,
    ...(p.mensaje ? { solicitacaoPagador: p.mensaje } : {}),
  }, env)
  if (r.txid !== txid || typeof r.pixCopiaECola !== 'string') throw new Error('Efí no devolvió el cobro completo.')
  if (aCentavos(r.valor?.original) !== p.monto) throw new Error('Efí devolvió el cobro con otro monto. No lo uses.')
  return { txid, estado: String(r.status ?? 'ATIVA'), copiaYPega: r.pixCopiaECola, expiraEn: expira, pruebas: !c.produccion }
}

export interface ResultadoPix {
  /** true solo si el cobro está CONCLUIDA y lo pagado es exactamente el monto del cobro. */
  pagado: boolean
  /** ATIVA · CONCLUIDA · REMOVIDA_PELO_USUARIO_RECEBEDOR · REMOVIDA_PELO_PSP */
  estado: string
  txid: string
  /** En centavos (lo que pide el cobro). */
  monto: number
  /** En centavos (la suma de los Pix recibidos para este cobro). */
  pagadoMonto: number
  /** Identificador de cada Pix recibido (endToEndId). */
  pagos: string[]
  /** true = homologación: nadie pagó de verdad. En tu tienda publicada, no entregues nada si es true. */
  pruebas: boolean
  /** Una por cobro (sale de lo que respondió Efí): úsala con primeraVez para no entregar dos veces. */
  clave: string
}
/** Consulta el cobro en Efí (GET /v2/cob/:txid). Pasa `esperado.monto` con el de tu pedido. */
export async function consultarCobro(txid: string, esperado: { monto?: number } = {}, env: Env = process.env): Promise<ResultadoPix> {
  const c = configEfi(env)
  const r = await llamar('GET', `/v2/cob/${txidValido(txid)}`, undefined, env)
  if (r.txid !== txid) throw new Error('Efí devolvió otro cobro. No lo marques pagado.')
  if (r.chave !== undefined && r.chave !== c.chave) throw new Error('Efí: el cobro es de otra clave Pix, no de EFI_CHAVE_PIX. No lo marques pagado.')
  const monto = aCentavos(r.valor?.original)
  const pix = Array.isArray(r.pix) ? r.pix : []
  const pagadoMonto = pix.reduce((a: number, x: { valor?: unknown }) => a + (aCentavos(x.valor) || 0), 0)
  const res: ResultadoPix = { pagado: r.status === 'CONCLUIDA' && Number.isFinite(monto) && pagadoMonto === monto, estado: String(r.status), txid, monto, pagadoMonto, pagos: pix.map((x: { endToEndId?: unknown }) => String(x.endToEndId ?? '')).filter(Boolean), pruebas: !c.produccion, clave: `efi:${txid}` }
  if (esperado.monto !== undefined && res.monto !== esperado.monto) throw new Error(`Efí: el monto del cobro (${res.monto} centavos) no es el del pedido (${esperado.monto}). No lo marques pagado.`)
  return res
}

/**
 * Registra la dirección donde Efí avisa los pagos de tu clave Pix (PUT /v2/webhook/:chave). Si pusiste EFI_AVISO_HMAC,
 * se agrega ?hmac=… a la dirección; también ?ignorar= (si no, Efí le suma «/pix» al final).
 */
export async function registrarAviso(url: string, env: Env = process.env): Promise<{ webhookUrl: string }> {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    throw new Error('Efí: la dirección del aviso tiene que ser completa, con https://.')
  }
  if (u.protocol !== 'https:' || url.length > 500) throw new Error('Efí: la dirección del aviso tiene que ser https:// (y pública).')
  const hmac = env.EFI_AVISO_HMAC?.trim()
  if (hmac) u.searchParams.set('hmac', hmac)
  u.searchParams.set('ignorar', '')
  const c = configEfi(env)
  const r = await llamar('PUT', `/v2/webhook/${encodeURIComponent(c.chave)}`, { webhookUrl: u.toString() }, env)
  return { webhookUrl: String(r.webhookUrl ?? u.toString()) }
}

export interface Aviso {
  /**
   * Cada Pix recibido: confírmalo con consultarCobro(txid) antes de entregar. Su `clave` (el endToEndId que dice el aviso)
   * no prueba nada: para no entregar dos veces usa la `clave` de consultarCobro.
   */
  pagos: { txid: string | null; endToEndId: string; monto: number; clave: string }[]
}
const huella = (x: string) => createHash('sha256').update(x).digest()
/**
 * Revisa el aviso de Efí: el «hmac» que viene en la dirección se compara en tiempo constante con EFI_AVISO_HMAC (si lo
 * usas), y se leen los Pix recibidos. Lo de adentro no viene firmado: confirma cada uno con consultarCobro.
 */
export function verificarAviso(crudo: string | Uint8Array, hmacDeLaUrl?: string | null, env: Env = process.env): Aviso {
  const secreto = env.EFI_AVISO_HMAC?.trim()
  if (secreto) {
    if (secreto.length < 16) throw new Error('Efí: EFI_AVISO_HMAC es muy corto; usa uno largo y al azar (32 caracteres o más).')
    if (!hmacDeLaUrl || !timingSafeEqual(huella(hmacDeLaUrl), huella(secreto))) throw new Error('Efí: el aviso no trae el hmac correcto en la dirección. Se ignora.')
  }
  const texto = typeof crudo === 'string' ? crudo : Buffer.from(crudo).toString('utf8')
  if (!texto || texto.length > 1_000_000) throw new Error('Efí: el aviso viene vacío o es demasiado grande.')
  let e: { pix?: unknown }
  try {
    e = JSON.parse(texto)
  } catch {
    throw new Error('Efí: el aviso no es JSON.')
  }
  if (!e || !Array.isArray(e.pix)) throw new Error('Efí: el aviso no tiene la forma esperada (lista «pix»).')
  const pagos = e.pix
    .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && typeof (x as { endToEndId?: unknown }).endToEndId === 'string')
    .map((x) => ({ txid: typeof x.txid === 'string' && TXID.test(x.txid) ? x.txid : null, endToEndId: x.endToEndId as string, monto: aCentavos(x.valor), clave: x.endToEndId as string }))
  return { pagos }
}

/**
 * Efí puede mandar el mismo aviso más de una vez. primeraVez(clave) dice true solo la primera.
 * Ojo: esto vive en la memoria del servidor (se borra al reiniciar). En una app con base de datos, guarda la clave ahí.
 */
const vistos = new Map<string, number>()
export function primeraVez(clave: string, guardar: Map<string, number> = vistos): boolean {
  if (guardar.has(clave)) return false
  guardar.set(clave, Date.now())
  if (guardar.size > 10_000) guardar.delete(guardar.keys().next().value as string)
  return true
}
