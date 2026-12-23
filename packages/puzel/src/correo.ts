/**
 * El correo de la persona (Gmail, iCloud, Yahoo o dominio propio), con una contraseña de aplicación: IMAP para leer y
 * SMTP para enviar, siempre cifrado y con certificado válido. Aquí está lo que se hace con el buzón; quién puede hacerlo
 * lo decide el puente (correo-herramientas.ts). No hay cómo borrar, mover ni marcar: los buzones se abren solo para leer.
 *
 * Lo que trae un correo no es de fiar: se entrega como texto limpio y acotado, sin seguir enlaces ni bajar imágenes. Lo
 * que dice el servidor en un error tampoco se repite: solo se cuenta qué tipo de falla fue.
 */
import { randomBytes } from 'node:crypto'
import { closeSync, constants, existsSync, mkdirSync, openSync, realpathSync, writeFileSync } from 'node:fs'
import { posix } from 'node:path'
import type { ConnectionOptions } from 'node:tls'
import { ImapFlow, type MessageAddressObject, type MessageStructureObject } from 'imapflow'
import nodemailer from 'nodemailer'
import { safeTarget } from './add'
import { t as tr } from './idioma'
import { nombreServidor } from './salida-red'

export interface ServidorCorreo { host: string; port: number; /** empieza sin cifrar y exige pasar a cifrado antes de decir la clave */ starttls?: boolean }
/** Lo que se guarda de una cuenta de correo, junto a las demás sesiones (servicios-cuentas.ts). */
export interface DatosCorreo {
  direccion: string
  /** la contraseña de aplicación: nunca sale de este computador hacia la pantalla, la IA ni los registros */
  secreto: string
  imap: ServidorCorreo & { usuario: string }
  smtp: ServidorCorreo & { usuario: string }
}
/** Solo para las pruebas: servidores de mentira en este computador, con su propio certificado. El nombre se revisa igual. */
export interface OpcionesCorreo { prueba?: { ca: string; imap: number; smtp: number } }

// ---------- qué servidores usa cada dirección ----------

const PROVEEDORES = {
  gmail: { dominio: /^(gmail|googlemail)\.com$/, imap: { host: 'imap.gmail.com', port: 993 }, smtp: { host: 'smtp.gmail.com', port: 465 } },
  icloud: { dominio: /^(icloud|me|mac)\.com$/, imap: { host: 'imap.mail.me.com', port: 993 }, smtp: { host: 'smtp.mail.me.com', port: 587, starttls: true } },
  yahoo: { dominio: /^((yahoo|myyahoo)\.(?!co\.jp$)[a-z.]+|(ymail|rocketmail)\.com)$/, imap: { host: 'imap.mail.yahoo.com', port: 993 }, smtp: { host: 'smtp.mail.yahoo.com', port: 465 } },
} satisfies Record<string, { dominio: RegExp; imap: ServidorCorreo; smtp: ServidorCorreo }>
const DE_MICROSOFT = /^(outlook|hotmail|live|msn|passport)\.[a-z.]+$/
const SERVIDOR_MICROSOFT = /(^|\.)(office365|outlook|hotmail|live)\.com$/
/** Una sola dirección, sin nombre, comillas ni comentarios: lo que se muestra es exactamente a donde llega. */
const DIRECCION = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z][A-Za-z0-9-]*[A-Za-z0-9]$/
export const esDireccion = (x: unknown): x is string => typeof x === 'string' && x.length <= 254 && DIRECCION.test(x)

const texto = (x: unknown) => (typeof x === 'string' ? x.trim() : '')
function servidor(x: unknown, puerto: number): ServidorCorreo {
  const s = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const host = nombreServidor(texto(s.host))
  const port = s.port === undefined || s.port === '' ? puerto : Number(s.port)
  if (!host || !Number.isInteger(port) || port < 1 || port > 65_535) throw new Error(tr('correo.error.servidor_mal_escrito'))
  if (SERVIDOR_MICROSOFT.test(host)) throw new Error(tr('correo.error.microsoft'))
  return { host, port, ...([143, 25, 587, 2525].includes(port) ? { starttls: true } : {}) }
}
/** Lo que escribió la persona → una cuenta por probar. Con las direcciones conocidas, los servidores los pone Puzel. */
export function datosCorreo(x: Record<string, unknown>): DatosCorreo {
  const direccion = texto(x.direccion)
  if (!esDireccion(direccion)) throw new Error(tr('correo.error.direccion'))
  const [local, dominio] = [direccion.slice(0, direccion.lastIndexOf('@')), direccion.slice(direccion.lastIndexOf('@') + 1).toLowerCase()]
  if (DE_MICROSOFT.test(dominio)) throw new Error(tr('correo.error.microsoft'))
  const ids = Object.keys(PROVEEDORES) as (keyof typeof PROVEEDORES)[]
  const id = ids.find((k) => PROVEEDORES[k].dominio.test(dominio)) ?? ids.find((k) => k === x.proveedor)
  // Google y Apple muestran la clave en grupos para leerla mejor: los espacios no son parte de ella
  const secreto = typeof x.secreto === 'string' ? (id ? x.secreto.replace(/\s+/g, '') : x.secreto) : ''
  if (!secreto || secreto.length > 500 || /[\0\r\n]/.test(secreto)) throw new Error(tr('correo.error.sin_clave'))
  if (id) {
    const p = PROVEEDORES[id]
    // Apple pide solo el nombre para leer y la dirección entera para enviar
    return { direccion, secreto, imap: { ...p.imap, usuario: id === 'icloud' ? local : direccion }, smtp: { ...p.smtp, usuario: direccion } }
  }
  const usuario = texto(x.usuario) || direccion
  if (usuario.length > 254 || /[\0\r\n]/.test(usuario)) throw new Error(tr('correo.error.direccion'))
  return { direccion, secreto, imap: { ...servidor(x.imap, 993), usuario }, smtp: { ...servidor(x.smtp, 465), usuario } }
}

// ---------- conectarse ----------

export class FallaCorreo extends Error {
  constructor(readonly que: 'clave' | 'certificado' | 'servidor' | 'otro') {
    super(tr(`correo.falla.${que}`))
  }
}
/** Un error de las librerías → qué pasó, sin repetir nada de lo que dijo el servidor. */
function falla(e: unknown): Error {
  if (e instanceof FallaCorreo || e instanceof NoSirve) return e
  const x = (e ?? {}) as { code?: unknown; message?: unknown; authenticationFailed?: boolean; cause?: { code?: unknown } }
  const code = `${String(x.code ?? '')} ${String(x.cause?.code ?? '')}`
  const dice = String(x.message ?? '')
  if (x.authenticationFailed || /EAUTH/.test(code)) return new FallaCorreo('clave')
  if (/CERT|SELF_SIGNED|UNABLE_TO_|ERR_TLS|ERR_SSL|ETLS|TLSFailed/i.test(code) || /certificate|altnames|starttls|\btls\b|\bssl\b/i.test(dice)) return new FallaCorreo('certificado')
  if (/ENOTFOUND|ECONN|ETIMEDOUT|TIMEOUT|EAI_AGAIN|EHOST|ENET|EDNS|ESOCKET|NoConnection/i.test(code)) return new FallaCorreo('servidor')
  return new FallaCorreo('otro')
}
/** Lo que pidió la IA no se puede: se le explica a ella. */
export class NoSirve extends Error {}

const cifrado = (s: ServidorCorreo, o: OpcionesCorreo): ConnectionOptions => ({ rejectUnauthorized: true, minVersion: 'TLSv1.2', servername: s.host, ...(o.prueba ? { ca: o.prueba.ca } : {}) })

async function conImap<T>(c: DatosCorreo, o: OpcionesCorreo, f: (i: ImapFlow) => Promise<T>): Promise<T> {
  const i = new ImapFlow({
    host: o.prueba ? '127.0.0.1' : c.imap.host, port: o.prueba?.imap ?? c.imap.port, secure: !c.imap.starttls, ...(c.imap.starttls ? { doSTARTTLS: true } : {}), servername: c.imap.host, tls: cifrado(c.imap, o),
    auth: { user: c.imap.usuario, pass: c.secreto }, logger: false, disableAutoIdle: true, clientInfo: { name: 'Puzel' },
    connectionTimeout: 15_000, greetingTimeout: 10_000, socketTimeout: 45_000,
  })
  i.on('error', () => {})
  try {
    await i.connect()
    return await f(i)
  } catch (e) {
    throw falla(e)
  } finally {
    i.close()
  }
}
const porSmtp = (c: DatosCorreo, o: OpcionesCorreo) =>
  nodemailer.createTransport({
    host: o.prueba ? '127.0.0.1' : c.smtp.host, port: o.prueba?.smtp ?? c.smtp.port, secure: !c.smtp.starttls, requireTLS: true, tls: cifrado(c.smtp, o), auth: { user: c.smtp.usuario, pass: c.secreto },
    // sin el nombre de este computador, y sin leer archivos ni direcciones
    name: '[127.0.0.1]', logger: false, disableFileAccess: true, disableUrlAccess: true, connectionTimeout: 15_000, greetingTimeout: 10_000, socketTimeout: 45_000,
  })

/** Entra a leer y a enviar, sin hacer nada. Devuelve los datos con el usuario que funcionó. */
export async function probarCorreo(c: DatosCorreo, o: OpcionesCorreo = {}): Promise<DatosCorreo> {
  let bien = c
  try {
    await conImap(c, o, async () => {})
  } catch (e) {
    // Apple: si con el nombre solo no entra, dice que se pruebe con la dirección entera
    if (!(e instanceof FallaCorreo && e.que === 'clave' && c.imap.usuario !== c.direccion && c.imap.host === PROVEEDORES.icloud.imap.host)) throw e
    bien = { ...c, imap: { ...c.imap, usuario: c.direccion } }
    await conImap(bien, o, async () => {})
  }
  const s = porSmtp(bien, o)
  try {
    await s.verify()
  } catch (e) {
    throw falla(e)
  } finally {
    s.close()
  }
  return bien
}

// ---------- texto limpio ----------

/** Letras que no se ven o que dan vuelta el orden de lo escrito: sirven para esconder cosas. (Quedan las de los emojis.) */
const INVISIBLES = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\u3164\uFE00-\uFE0E\uFEFF\uFFA0\uFFF9-\uFFFB\u{E0000}-\u{E0FFF}]/gu
/** Las que unen letras sirven en árabe, persa, hindi y emojis; entre letras latinas o números no se ven y esconden cosas. */
const UNIONES = /(?<=^|[\p{Script=Latin}\p{N}\p{P}\s\u200C\u200D])[\u200C\u200D]+/gu
export const limpio = (x: string) => x.replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n').replace(INVISIBLES, '').replace(UNIONES, '')
/** Lo mismo en todo un pedido de la IA: también los nombres de sus campos. */
export const sinOcultas = (x: unknown): unknown =>
  typeof x === 'string' ? limpio(x) : Array.isArray(x) ? x.map(sinOcultas) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [limpio(k), sinOcultas(v)])) : x
/** En un solo renglón y corto: asuntos, nombres. */
export const renglon = (x: unknown, n = 200) => {
  const s = limpio(String(x ?? '')).replace(/\s+/g, ' ').trim()
  return s.length > n ? `${s.slice(0, n - 1)}…` : s
}

const ACENTOS: Record<string, string> = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', uml: '\u0308', cedil: '\u0327', ring: '\u030a' }
const SIGNOS: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', iquest: '¿', iexcl: '¡', laquo: '«', raquo: '»', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', euro: '€', pound: '£', cent: '¢', yen: '¥', copy: '©', reg: '®', trade: '™', bull: '•', middot: '·', deg: '°', ordm: 'º', ordf: 'ª', times: '×', szlig: 'ß', oslash: 'ø', Oslash: 'Ø', aelig: 'æ', AElig: 'Æ', zwnj: '', zwj: '', shy: '' }
const sinEntidades = (x: string) =>
  x.replace(/&(?:#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6})|([A-Za-z]{2,8}));/g, (todo, d?: string, h?: string, n?: string) => {
    if (n) return SIGNOS[n] ?? (ACENTOS[n.slice(1)] ? `${n[0]}${ACENTOS[n.slice(1)]}`.normalize('NFC') : todo)
    const c = d ? Number(d) : parseInt(h!, 16)
    return c > 0 && c <= 0x10ffff && !(c >= 0xd800 && c <= 0xdfff) ? String.fromCodePoint(c) : ''
  })
const SIN_TEXTO = new Set(['script', 'style', 'head', 'title', 'template', 'noscript', 'svg', 'math', 'object', 'iframe', 'select', 'textarea'])
const VACIAS = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'wbr', 'col', 'area', 'base', 'embed', 'source', 'track', 'param'])
const DE_BLOQUE = /^(p|div|tr|table|h[1-6]|ul|ol|li|blockquote|pre|section|article|header|footer|hr|br)$/
const ESCONDIDA = /(^|[\s"';])hidden([\s"'=/]|$)|display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0(px|pt|em|rem|%)?\s*(!|;|"|'|$)|opacity\s*:\s*0(\.0+)?\s*(!|;|"|'|$)|max-height\s*:\s*0(px)?\s*(!|;|"|'|$)/i
/**
 * El texto de un correo con formato. No se arma ninguna página: se recorren las etiquetas y queda lo que se lee, sin
 * programas, sin imágenes y sin lo que el correo esconde a la vista. De los enlaces queda la dirección, para que se vea.
 */
export function deHtml(html: string): string {
  let r = ''
  let i = 0
  /** dentro de algo que no se muestra: cuál etiqueta y cuántas veces está abierta */
  let fuera: { que: string; n: number } | null = null
  let enlace = ''
  while (i < html.length) {
    const a = html.indexOf('<', i)
    if (!fuera) r += html.slice(i, a < 0 ? undefined : a).replace(/\s+/g, ' ')
    if (a < 0) break
    if (html.startsWith('<!--', a)) {
      const f = html.indexOf('-->', a + 4)
      if (f < 0) break
      i = f + 3
      continue
    }
    // «<» suelto es texto
    if (!/[a-z/!?]/i.test(html[a + 1] ?? '')) {
      if (!fuera) r += '<'
      i = a + 1
      continue
    }
    const f = html.indexOf('>', a)
    if (f < 0) break
    const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9]*)/.exec(html.slice(a, a + 40))
    i = f + 1
    // <!doctype>, <?xml>
    if (!m) continue
    const que = m[2]!.toLowerCase()
    const cierra = !!m[1]
    const dentro = html.slice(a + m[0].length, Math.min(f, a + 4000))
    if (fuera) {
      if (que === fuera.que) fuera.n += cierra ? -1 : dentro.endsWith('/') ? 0 : 1
      if (fuera.n <= 0) fuera = null
      continue
    }
    if (!cierra && !VACIAS.has(que) && !dentro.endsWith('/') && (SIN_TEXTO.has(que) || ESCONDIDA.test(dentro))) {
      fuera = { que, n: 1 }
      continue
    }
    if (que === 'a') {
      if (cierra && enlace) r += ` (${enlace})`
      const u = cierra ? '' : (/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(dentro)?.slice(1).find((x) => x !== undefined) ?? '')
      enlace = /^https?:\/\//i.test(u) ? renglon(sinEntidades(u), 300) : ''
    }
    if (que === 'td' || que === 'th') r += ' '
    if (DE_BLOQUE.test(que)) r += !cierra && que === 'li' ? '\n- ' : '\n'
  }
  return sinEntidades(r)
}
export const parrafos = (x: string) => limpio(x).replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()

// ---------- leer ----------

export type Donde = 'entrada' | 'enviados' | 'todos'
export const DONDE: Donde[] = ['entrada', 'enviados', 'todos']
const MAX_TEXTO = 15_000
const MAX_BAJAR = 400_000
export const recortar = (t: string) => ({ texto: t.slice(0, MAX_TEXTO), recortado: t.length > MAX_TEXTO })
/** Lo más grande que se guarda de un adjunto. */
export const MAX_ADJUNTO = 20 * 1024 * 1024

async function carpeta(i: ImapFlow, donde: Donde | 'borradores'): Promise<string> {
  if (donde === 'entrada') return 'INBOX'
  const usos = { enviados: ['\\Sent'], todos: ['\\All', '\\Archive'], borradores: ['\\Drafts'] }[donde]
  const todas = await i.list()
  for (const u of usos) {
    const c = todas.find((x) => x.specialUse === u)
    if (c) return c.path
  }
  throw new NoSirve(`Este correo no tiene la carpeta «${donde}».`)
}
/** Abre la carpeta solo para leer: el servidor no acepta cambios en ella, ni marcar como leído. */
const abrir = async (i: ImapFlow, donde: Donde) => i.mailboxOpen(await carpeta(i, donde), { readOnly: true })

export interface Adjunto { n: number; nombre: string; tipo: string; tamano: number }
interface ConParte extends Adjunto { parte: string }
/** Los adjuntos y las partes de texto, según la forma que dice el servidor. Un correo dentro de otro es un adjunto. */
function partes(raiz: MessageStructureObject | undefined): { adjuntos: ConParte[]; plano?: string; html?: string } {
  const r: { adjuntos: ConParte[]; plano?: string; html?: string } = { adjuntos: [] }
  let vistas = 0
  const ver = (x: MessageStructureObject, hondo: number) => {
    if (hondo > 20 || ++vistas > 300) return
    const tipo = String(x.type ?? '').toLowerCase()
    if (x.childNodes?.length && tipo !== 'message/rfc822') return x.childNodes.forEach((y) => ver(y, hondo + 1))
    const parte = x.part || '1'
    const nombre = x.dispositionParameters?.filename ?? x.parameters?.name ?? ''
    const adjunto = String(x.disposition ?? '').toLowerCase() === 'attachment' || !!nombre
    if (!adjunto && tipo === 'text/plain') return void (r.plano ??= parte)
    if (!adjunto && tipo === 'text/html') return void (r.html ??= parte)
    const enBase64 = String(x.encoding ?? '').toLowerCase() === 'base64'
    if (adjunto || !tipo.startsWith('text/')) r.adjuntos.push({ n: r.adjuntos.length + 1, parte, nombre: renglon(nombre, 150) || tipo, tipo: renglon(tipo, 80), tamano: Math.round((Number(x.size) || 0) * (enBase64 ? 0.73 : 1)) })
  }
  if (raiz) ver(raiz, 0)
  return r
}
async function bajar(i: ImapFlow, uid: number, parte: string, tope: number): Promise<{ b: Buffer; entero: boolean }> {
  const d = await i.download(String(uid), parte, { uid: true, maxBytes: tope + 1, chunkSize: 512 * 1024 })
  if (!d.content) return { b: Buffer.alloc(0), entero: true }
  const p: Buffer[] = []
  let n = 0
  for await (const c of d.content) {
    p.push(c as Buffer)
    n += (c as Buffer).length
    if (n > tope) break
  }
  return { b: Buffer.concat(p).subarray(0, tope), entero: n <= tope }
}

export interface Resumen { id: string; fecha: string; de: string; para: string; asunto: string; sinLeer: boolean; adjuntos: number }
const quien = (x?: MessageAddressObject[]) => (x ?? []).slice(0, 20).map((a) => renglon(a.name ? `${a.name} <${a.address ?? ''}>` : a.address, 200)).join(', ')
const cuando = (x: unknown) => {
  const d = new Date(x as string)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16).replace('T', ' ')
}

/** Un buzón: lo mismo con contraseña de aplicación (IMAP, aquí) que con el permiso de Google (google.ts). */
export interface Buzon {
  direccion: string
  /** por aquí se ven los adjuntos, pero no se pueden bajar */
  sinAdjuntos?: boolean
  /** total null: no se sabe cuántos hay */
  buscar: (q: Busqueda) => Promise<{ total: number | null; correos: Resumen[]; /** cuántos no quiso mostrar el servicio */ ocultos?: number }>
  leer: (id: unknown) => Promise<Leido>
  /** lo que hace falta para contestar un correo en su mismo hilo; `de`: las direcciones que aparecen en él */
  hilo: (id: unknown) => Promise<{ asunto: string; messageId: string; de: string; hilo?: string }>
  guardar: (x: { id: unknown; n: unknown; dir: string; archivo: string }) => Promise<{ archivo: string; tamano: number }>
  borrador: (m: Mensaje) => Promise<void>
  /** devuelve las direcciones que el servidor no aceptó */
  enviar: (m: Mensaje) => Promise<{ rechazadas: string[] }>
}
export const porImap = (c: DatosCorreo, o: OpcionesCorreo = {}): Buzon => ({
  direccion: c.direccion,
  buscar: (q) => buscarCorreos(c, q, o),
  leer: (id) => leerCorreo(c, id, o),
  hilo: async (id) => {
    const h = await hiloDe(c, id, o)
    return { ...h, de: h.de.join(', ') }
  },
  guardar: (x) => guardarAdjunto(c, x, o),
  borrador: (m) => dejarBorrador(c, m, o),
  enviar: (m) => enviarCorreo(c, m, o),
})

export interface Busqueda { texto?: string; de?: string; asunto?: string; desde?: string; hasta?: string; sinLeer?: boolean; donde?: Donde; cuantos?: number }
export const buscarCorreos = (c: DatosCorreo, q: Busqueda, o: OpcionesCorreo = {}): Promise<{ total: number; correos: Resumen[] }> =>
  conImap(c, o, async (i) => {
    const donde = q.donde ?? 'entrada'
    const caja = await abrir(i, donde)
    const uids = (await i.search({ ...(q.texto ? { text: q.texto } : {}), ...(q.de ? { from: q.de } : {}), ...(q.asunto ? { subject: q.asunto } : {}), ...(q.desde ? { since: q.desde } : {}), ...(q.hasta ? { before: q.hasta } : {}), ...(q.sinLeer ? { seen: false } : {}), ...(q.texto || q.de || q.asunto || q.desde || q.hasta || q.sinLeer ? {} : { all: true }) }, { uid: true })) || []
    const ultimos = [...uids].sort((a, b) => b - a).slice(0, Math.min(Math.max(q.cuantos ?? 10, 1), 25))
    const correos: Resumen[] = []
    if (ultimos.length)
      for (const m of await i.fetchAll(ultimos.join(','), { uid: true, envelope: true, bodyStructure: true, flags: true }, { uid: true }))
        correos.push({ id: `${donde}.${caja.uidValidity}.${m.uid}`, fecha: cuando(m.envelope?.date), de: quien(m.envelope?.from), para: quien(m.envelope?.to), asunto: renglon(m.envelope?.subject), sinLeer: !m.flags?.has('\\Seen'), adjuntos: partes(m.bodyStructure).adjuntos.length })
    return { total: uids.length, correos: correos.sort((a, b) => ultimos.indexOf(Number(a.id.split('.')[2])) - ultimos.indexOf(Number(b.id.split('.')[2]))) }
  })

/** Encuentra un correo por el id que dio la búsqueda. Si el buzón cambió de numeración, ese id ya no vale. */
async function elCorreo(i: ImapFlow, id: unknown) {
  const m = /^(entrada|enviados|todos)\.(\d{1,20})\.(\d{1,10})$/.exec(String(id ?? ''))
  if (!m) throw new NoSirve('Ese id de correo no existe: usa uno de los que entrega «buscar».')
  const caja = await abrir(i, m[1] as Donde)
  const x = String(caja.uidValidity) === m[2] ? await i.fetchOne(m[3]!, { uid: true, envelope: true, bodyStructure: true }, { uid: true }) : false
  if (!x) throw new NoSirve('Ese correo ya no está ahí. Búscalo de nuevo.')
  return x
}
export interface Leido { fecha: string; de: string; responderA: string; para: string; cc: string; asunto: string; texto: string; recortado: boolean; adjuntos: Adjunto[] }
export const leerCorreo = (c: DatosCorreo, id: unknown, o: OpcionesCorreo = {}): Promise<Leido> =>
  conImap(c, o, async (i) => {
    const x = await elCorreo(i, id)
    const p = partes(x.bodyStructure)
    let texto = ''
    let entero = true
    for (const [parte, como] of [[p.plano, (s: string) => s], [p.html, deHtml]] as const) {
      if (!parte || texto) continue
      const d = await bajar(i, x.uid, parte, MAX_BAJAR)
      entero = d.entero
      texto = parrafos(como(d.b.toString('utf8')))
    }
    const e = x.envelope ?? {}
    return { fecha: cuando(e.date), de: quien(e.from), responderA: quien(e.replyTo), para: quien(e.to), cc: quien(e.cc), asunto: renglon(e.subject), texto: texto.slice(0, MAX_TEXTO), recortado: !entero || texto.length > MAX_TEXTO, adjuntos: p.adjuntos.map(({ parte: _, ...a }) => a) }
  })
/** Lo que hace falta para contestar un correo en su mismo hilo. */
export const hiloDe = (c: DatosCorreo, id: unknown, o: OpcionesCorreo = {}): Promise<{ asunto: string; messageId: string; de: string[] }> =>
  conImap(c, o, async (i) => {
    const e = (await elCorreo(i, id)).envelope ?? {}
    return { asunto: renglon(e.subject), messageId: /^<[\x21-\x3b\x3d\x3f-\x7e]{1,500}>$/.test(e.messageId ?? '') ? e.messageId! : '', de: [...(e.from ?? []), ...(e.replyTo ?? []), ...(e.to ?? []), ...(e.cc ?? [])].map((a) => String(a.address ?? '').toLowerCase()).filter(esDireccion) }
  })

// ---------- guardar un adjunto ----------

/** Solo documentos, imágenes, sonido, video y datos: nada que corra, que se abra como página ni que configure la app. */
const SE_GUARDAN = new Set('pdf png jpg jpeg webp gif avif heic bmp tif tiff csv tsv txt rtf doc docx xls xlsx ppt pptx odt ods odp ics vcf mp3 wav m4a ogg mp4 mov webm zip'.split(' '))
const RESERVADOS = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i
/** Programas que dicen ser otra cosa: Windows, Linux, Mac y guiones. */
const esPrograma = (b: Buffer) => ['4d5a', '7f454c46', 'feedface', 'feedfacf', 'cefaedfe', 'cffaedfe', 'cafebabe', '2321'].some((x) => b.subarray(0, x.length / 2).toString('hex') === x)

/** Dónde queda en la app: lo que pidió la IA o, si no pidió nada, adjuntos/<su nombre>. */
export function destinoAdjunto(dir: string, pedido: string, nombre: string): string {
  const rel = pedido || `adjuntos/${renglon(nombre, 100).normalize('NFC').replace(/[^\p{L}\p{N} ._()-]+/gu, '-').replace(/^[\s.-]+/, '').replace(/[\s.]+$/, '') || 'archivo'}`
  const partes = rel.split('/')
  if (rel.length > 300 || partes.some((p) => !/^[\p{L}\p{N}_(][\p{L}\p{N} ._()-]{0,120}$/u.test(p) || /[\s.]$/.test(p) || RESERVADOS.test(p) || p === 'node_modules')) throw new NoSirve('Ese nombre no sirve: usa una ruta dentro de la app, sin carpetas ni archivos ocultos.')
  if (!SE_GUARDAN.has(posix.extname(rel).slice(1).toLowerCase())) throw new NoSirve(`Ese tipo de archivo no se guarda. Se puede: ${[...SE_GUARDAN].join(', ')}.`)
  let abs = ''
  try {
    abs = safeTarget(dir, rel)
  } catch {
    throw new NoSirve('Esa ruta no queda dentro de la app.')
  }
  if (existsSync(abs)) throw new NoSirve(`Ya hay algo en ${rel}, y no se escribe encima. Elige otro nombre.`)
  return rel
}
/**
 * Escribe un archivo nuevo dentro de la app. La IA puede cambiar una carpeta por un enlace en cualquier momento, también
 * entre que se mira y se escribe: por eso cada carpeta se abre sin seguir enlaces, y desde ahí se sigue por lo ya
 * abierto (/proc/self/fd) y no por el nombre.
 */
export function guardarSinEnlaces(dir: string, rel: string, b: Buffer): void {
  const partes = rel.split('/')
  const nombre = partes.pop()!
  const { O_DIRECTORY, O_NOFOLLOW, O_RDONLY, O_WRONLY, O_CREAT, O_EXCL } = constants
  let aqui = openSync(realpathSync(dir), O_RDONLY | O_DIRECTORY | O_NOFOLLOW)
  try {
    for (const p of partes) {
      const f = `/proc/self/fd/${aqui}/${p}`
      try {
        mkdirSync(f)
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      }
      const dentro = openSync(f, O_RDONLY | O_DIRECTORY | O_NOFOLLOW)
      closeSync(aqui)
      aqui = dentro
    }
    const fd = openSync(`/proc/self/fd/${aqui}/${nombre}`, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0o644)
    try {
      writeFileSync(fd, b)
    } finally {
      closeSync(fd)
    }
  } catch (e) {
    const c = (e as NodeJS.ErrnoException).code
    if (c === 'EEXIST') throw new NoSirve(`Ya hay algo en ${rel}, y no se escribe encima. Elige otro nombre.`)
    if (c === 'ELOOP' || c === 'ENOTDIR') throw new NoSirve('Esa ruta no queda dentro de la app.')
    throw e
  } finally {
    closeSync(aqui)
  }
}
/** Guarda en la app algo que viene de afuera. Primero revisa dónde quedaría y de qué tipo es; recién ahí lo baja. */
export async function guardarBajado(dir: string, pedido: string, nombre: string, bajar: () => Promise<Buffer>): Promise<{ archivo: string; tamano: number }> {
  // con el nombre de la IA, el tipo del original también tiene que ser de los que se guardan
  destinoAdjunto(dir, '', nombre)
  const rel = destinoAdjunto(dir, pedido, nombre)
  const b = await bajar()
  if (esPrograma(b)) throw new NoSirve('Ese archivo es un programa disfrazado de otra cosa: no se guarda.')
  guardarSinEnlaces(dir, rel, b)
  return { archivo: rel, tamano: b.length }
}
export const guardarAdjunto = (c: DatosCorreo, x: { id: unknown; n: unknown; dir: string; archivo: string }, o: OpcionesCorreo = {}): Promise<{ archivo: string; tamano: number }> =>
  conImap(c, o, async (i) => {
    const m = await elCorreo(i, x.id)
    const a = partes(m.bodyStructure).adjuntos.find((y) => y.n === x.n)
    if (!a) throw new NoSirve('Ese correo no tiene ese adjunto: mira sus números con «leer».')
    return guardarBajado(x.dir, x.archivo, a.nombre, async () => {
      const muyGrande = () => new NoSirve(`Ese adjunto pasa de ${MAX_ADJUNTO / 1024 / 1024} MB: es muy grande para guardarlo.`)
      if (a.tamano > MAX_ADJUNTO * 1.05) throw muyGrande()
      const { b, entero } = await bajar(i, m.uid, a.parte, MAX_ADJUNTO)
      if (!entero) throw muyGrande()
      return b
    })
  })

// ---------- escribir ----------

/** Un mensaje ya revisado. Lo que la persona ve al dar permiso es esto mismo, y esto mismo se envía. */
export interface Mensaje { de: string; para: string[]; cc: string[]; cco: string[]; asunto: string; texto: string; /** a qué correo contesta, y quiénes estaban en él */ responde?: { asunto: string; messageId: string; de?: string[]; /** el id del correo, para el MCP de Gmail */ hilo?: string } }
const MAX_PARA = 20
const MAX_ENVIO = 20_000
export function mensajeDe(de: string, x: Record<string, unknown>, responde?: Mensaje['responde']): Mensaje {
  const lista = (y: unknown): string[] => {
    const l = y === undefined || y === null ? [] : typeof y === 'string' ? [y] : y
    if (!Array.isArray(l) || !l.every(esDireccion)) throw new NoSirve('Los destinatarios van como una lista de direcciones simples, por ejemplo ["ana@ejemplo.com"].')
    return [...new Set(l)]
  }
  const [para, cc, cco] = [lista(x.para), lista(x.cc), lista(x.cco)]
  if (!para.length) throw new NoSirve('Falta a quién va dirigido («para»).')
  if (para.length + cc.length + cco.length > MAX_PARA) throw new NoSirve(`Son demasiados destinatarios: el máximo es ${MAX_PARA}.`)
  if (typeof x.asunto !== 'string' || typeof x.texto !== 'string') throw new NoSirve('Faltan «asunto» y «texto», los dos como texto.')
  const asunto = limpio(x.asunto).replace(/\s+/g, ' ').trim()
  // muchos renglones vacíos empujarían el resto fuera de la vista de quien decide si se envía
  const texto = limpio(x.texto).split('\n').map((r) => r.trimEnd()).join('\n').replace(/\n{4,}/g, '\n\n\n').trim()
  if (!texto) throw new NoSirve('El mensaje está vacío.')
  if (asunto.length > 300 || texto.length > MAX_ENVIO) throw new NoSirve(`El mensaje es muy largo: hasta 300 letras de asunto y ${MAX_ENVIO} de texto.`)
  // nadie lo cambia entre que se muestra y se envía
  for (const l of [para, cc, cco]) Object.freeze(l)
  return Object.freeze({ de, para, cc, cco, asunto, texto, ...(responde ? { responde } : {}) })
}
// ---------- direcciones parecidas ----------

export const direccionesDe = (x: string): string[] => (x.slice(0, 20_000).match(/[^\s<>,;"()]+@[^\s<>,;"()]+/g) ?? []).map((y) => y.toLowerCase()).filter(esDireccion)
/** Como se ve de pasada: 0 y o, 1 y l, rn y m, con o sin puntos y guiones. */
const aLaVista = (x: string) => x.toLowerCase().replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/[0]/g, 'o').replace(/[1i|]/g, 'l').replace(/5/g, 's').replace(/[._+-]/g, '')
/** ¿Se llega de una a otra con un solo cambio (una letra más, menos, distinta, o dos dadas vuelta)? */
function aUnaLetra(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b
  let i = 0
  while (a[i] !== undefined && a[i] === b[i]) i++
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1)) return true
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)
}
/** De estas direcciones, las que se parecen a una conocida sin ser la misma: un truco común para desviar una respuesta. */
export function parecidas(estas: string[], conocidas: Iterable<string>): { es: string; parece: string }[] {
  const todas = [...conocidas].map((x) => x.toLowerCase())
  const partes = (x: string) => [x.slice(0, x.lastIndexOf('@')), x.slice(x.lastIndexOf('@') + 1)] as const
  return estas.flatMap((es) => {
    const [quien, donde] = partes(es.toLowerCase())
    const parece = todas.find((c) => {
      const [q, d] = partes(c)
      if (q === quien && d === donde) return false
      const mismoDonde = d === donde
      const casiDonde = aLaVista(d) === aLaVista(donde) || (donde.length > 7 && aUnaLetra(d, donde)) || d.split('.')[0] === donde.split('.')[0]
      const casiQuien = aLaVista(q) === aLaVista(quien) || (quien.length > 5 && aUnaLetra(q, quien))
      return mismoDonde ? casiQuien : casiDonde && (q === quien || casiQuien)
    })
    return parece ? [{ es, parece }] : []
  })
}

/** El correo armado, tal como viaja: solo texto, sin formato ni adjuntos. */
export async function armado(m: Mensaje, conOcultas = false): Promise<{ crudo: Buffer; messageId: string }> {
  const dir = (l: string[]) => l.map((address) => ({ name: '', address }))
  const messageId = `<${randomBytes(18).toString('hex')}@${m.de.slice(m.de.lastIndexOf('@') + 1)}>`
  const t = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows', disableFileAccess: true, disableUrlAccess: true })
  const r = await t.sendMail({ from: { name: '', address: m.de }, to: dir(m.para), ...(m.cc.length ? { cc: dir(m.cc) } : {}), ...(conOcultas && m.cco.length ? { bcc: dir(m.cco) } : {}), subject: m.asunto, text: m.texto, messageId, ...(m.responde?.messageId ? { inReplyTo: m.responde.messageId, references: m.responde.messageId } : {}) })
  return { crudo: r.message as Buffer, messageId }
}
export async function dejarBorrador(c: DatosCorreo, m: Mensaje, o: OpcionesCorreo = {}): Promise<void> {
  const { crudo } = await armado(m, true)
  await conImap(c, o, async (i) => {
    if (!(await i.append(await carpeta(i, 'borradores'), crudo, ['\\Draft', '\\Seen']))) throw new FallaCorreo('otro')
  })
}
/** Lo envía. Devuelve las direcciones que el servidor no aceptó. */
export async function enviarCorreo(c: DatosCorreo, m: Mensaje, o: OpcionesCorreo = {}): Promise<{ rechazadas: string[] }> {
  const { crudo, messageId } = await armado(m)
  const s = porSmtp(c, o)
  let rechazadas: string[] = []
  try {
    const r = await s.sendMail({ envelope: { from: m.de, to: [...m.para, ...m.cc, ...m.cco] }, raw: crudo })
    rechazadas = (r.rejected ?? []).map(String)
  } catch (e) {
    throw falla(e)
  } finally {
    s.close()
  }
  // Gmail y otros guardan solos la copia en «Enviados»; en los que no, la deja Puzel. Si falla, el correo igual ya salió
  await conImap(c, o, async (i) => {
    const enviados = await carpeta(i, 'enviados')
    await i.mailboxOpen(enviados, { readOnly: true })
    if (!((await i.search({ header: { 'message-id': messageId } }, { uid: true })) || []).length) await i.append(enviados, crudo, ['\\Seen'])
  }).catch(() => {})
  return { rechazadas }
}
