/**
 * Gmail, Calendar, Drive y Planillas de la persona, por los servidores MCP oficiales de Google y con un cliente que ella
 * crea en SU Google Cloud: no hay servidor de Puzel en medio. Aquí está el permiso (OAuth para programas de escritorio,
 * con PKCE) y lo que se pide a cada servidor; qué puede hacer la IA lo decide google-herramientas.ts. Se usan solo las
 * herramientas de `SERVIDORES`: ninguna borra ni comparte.
 *
 * Google puede pedir su propia aprobación antes de enviar o cambiar algo (`input_required`). La contesta solo la persona,
 * en la pantalla de Puzel, y siempre «una vez». Se hace con fetch porque la librería de MCP todavía no trae esa versión.
 *
 * Fuentes, revisadas el 23-dic-2026: developers.google.com/identity/protocols/oauth2/native-app (entrar, renovar,
 * revocar), support.google.com/cloud/answer/15544987 (modo Personal), developers.google.com/workspace/guides/mcp-elicitation
 * (aprobaciones) y la referencia MCP de cada servicio en developers.google.com/workspace, con sus esquemas (tools/list).
 */
import { idiomaActual, t as tr } from './idioma'
import { deHtml, guardarBajado, limpio, MAX_ADJUNTO, NoSirve, parrafos, recortar, renglon, type Buzon, type Mensaje, type Resumen } from './correo'
import type { Accion } from './correo-herramientas'

// ---------- el cliente y los permisos ----------

export interface ClienteGoogle { id: string; secreto?: string; proyecto?: string }
export type ServicioGoogle = 'correo' | 'agenda' | 'drive' | 'planillas'
export type PermisosGoogle = Partial<Record<ServicioGoogle, 'leer' | 'escribir'>>
const A = 'https://www.googleapis.com/auth/'
/**
 * El permiso más chico que aceptan esas herramientas; de Drive, solo leer. El de crear eventos (`calendar.events`) también
 * dejaría cambiarlos y borrarlos, en todas las agendas de la persona: Google no ofrece uno menor por aquí, y se lo decimos.
 */
const ALCANCES: Record<ServicioGoogle, { leer: string[]; escribir?: string[] }> = {
  correo: { leer: [`${A}gmail.readonly`], escribir: [`${A}gmail.readonly`, `${A}gmail.compose`] },
  agenda: { leer: [`${A}calendar.events.readonly`], escribir: [`${A}calendar.events`] },
  drive: { leer: [`${A}drive.readonly`] },
  planillas: { leer: [`${A}spreadsheets.readonly`], escribir: [`${A}spreadsheets`] },
}
const SERVICIOS = Object.keys(ALCANCES) as ServicioGoogle[]
export const GOOGLE_ENTRAR = 'https://accounts.google.com/o/oauth2/v2/auth'
export const GOOGLE_PASES = 'https://oauth2.googleapis.com/token'
export const GOOGLE_REVOCAR = 'https://oauth2.googleapis.com/revoke'

/** El JSON que se baja de Google Cloud. De él solo se usan el cliente y el proyecto: las direcciones las pone Puzel. */
export function clienteGoogle(texto: unknown): ClienteGoogle {
  let x: unknown
  try {
    x = JSON.parse(String(texto).trim().replace(/^\uFEFF/, ''))
  } catch {
    throw new Error(tr('google.error.json'))
  }
  const c = (x && typeof x === 'object' ? x : {}) as { installed?: Record<string, unknown>; web?: unknown }
  if (!c.installed && c.web) throw new Error(tr('google.error.tipo_web'))
  const { client_id: id, client_secret: secreto, project_id: proyecto } = c.installed ?? {}
  if (typeof id !== 'string' || !/^\d{5,30}(-[a-z0-9]{1,60})?\.apps\.googleusercontent\.com$/.test(id)) throw new Error(tr('google.error.json'))
  if (secreto !== undefined && (typeof secreto !== 'string' || !/^[\w-]{10,200}$/.test(secreto))) throw new Error(tr('google.error.json'))
  return { id, ...(secreto ? { secreto: secreto as string } : {}), ...(typeof proyecto === 'string' && /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(proyecto) ? { proyecto } : {}) }
}
export function permisosPedidos(x: unknown): PermisosGoogle {
  const r: PermisosGoogle = {}
  for (const s of SERVICIOS) {
    const v = (x as Record<string, unknown> | null)?.[s]
    if (v === 'escribir' && ALCANCES[s].escribir) r[s] = 'escribir'
    else if (v === 'leer' || v === 'escribir') r[s] = 'leer'
  }
  if (!Object.keys(r).length) throw new Error(tr('google.error.sin_servicios'))
  return r
}
export const alcancesDe = (p: PermisosGoogle): string => ['openid', 'email', ...SERVICIOS.flatMap((s) => (p[s] ? ALCANCES[s][p[s]]! : []))].join(' ')
/** La persona puede desmarcar permisos en la página de Google: vale lo que quedó, y nunca más de lo que se pidió. */
export function permisosDados(pedidos: PermisosGoogle, scope: string): PermisosGoogle {
  const dados = new Set(scope.split(/\s+/))
  const r: PermisosGoogle = {}
  for (const s of SERVICIOS) for (const n of ['leer', 'escribir'] as const) if (pedidos[s] && (n === 'leer' || pedidos[s] === 'escribir') && ALCANCES[s][n]?.every((a) => dados.has(a))) r[s] = n
  return r
}
/** De quién es el pase. Llegó directo de Google por una conexión cifrada: no hace falta comprobar la firma. */
export function direccionDelPase(idToken: unknown, cliente: string): string {
  try {
    const x = JSON.parse(Buffer.from(String(idToken).split('.')[1]!, 'base64url').toString('utf8')) as { aud?: unknown; email?: unknown }
    if (x.aud === cliente && typeof x.email === 'string') return x.email.toLowerCase()
  } catch {}
  return ''
}

// ---------- pedirle algo a Google ----------

/** Qué falló, sin repetir lo que dijo el servidor. `duda`: pudo alcanzar a hacerlo. `pregunta`: pidió algo que Puzel no conoce. */
type Falla = 'entrar' | 'apagado' | 'permiso' | 'noesta' | 'mucho' | 'red' | 'grande' | 'duda' | 'pregunta' | 'otro'
export class FallaGoogle extends Error {
  constructor(readonly que: Falla) {
    super(tr(`google.falla.${que}`))
  }
}
/** Lo que Google le pregunta a la persona, con sus palabras. */
export interface PideGoogle { dice: string; pregunta: string }
export interface Pedido {
  /** lo más grande que se recibe */
  tope?: number
  /** lo que se está por hacer, para mostrarlo junto a lo que pregunta Google */
  muestra?: { mensaje?: Mensaje; /** ese mensaje queda en los borradores */ borrador?: boolean; accion?: Accion }
}
/** Le pide algo a una herramienta de Google con el pase puesto (servicios-cuentas.ts lo pone y lo renueva). */
export type Api = (s: ServicioGoogle, que: string, args: Record<string, unknown>, o?: Pedido) => Promise<any>
/** Le muestra a la persona lo que pregunta Google. Si no lo permite, falla. */
export type Aprobar = (p: PideGoogle, muestra?: Pedido['muestra']) => Promise<void>

/** Los únicos servidores que reciben el pase, y lo único que se les pide. */
const SERVIDORES: Record<ServicioGoogle, { host: string; lee: string[]; escribe: string[] }> = {
  correo: { host: 'gmailmcp', lee: ['search_threads', 'get_message', 'list_labels'], escribe: ['create_draft', 'send_message'] },
  agenda: { host: 'calendarmcp', lee: ['list_events'], escribe: ['create_event'] },
  drive: { host: 'drivemcp', lee: ['search_files', 'get_file_metadata', 'read_file_content', 'download_file_content'], escribe: [] },
  planillas: { host: 'sheetsmcp', lee: ['get_spreadsheet', 'get_values'], escribe: ['update_values', 'append_values'] },
}
const VERSION = '2026-07-28'
const META = { 'io.modelcontextprotocol/protocolVersion': VERSION, 'io.modelcontextprotocol/clientInfo': { name: 'Puzel', version: '1.0.0' }, 'io.modelcontextprotocol/clientCapabilities': { elicitation: { form: {} } } }
const HABLA = { es: 'es-419, es;q=0.9, en;q=0.5', en: 'en', zh: 'zh-CN, zh;q=0.9, en;q=0.5' }
const TOPE = 8 * 1024 * 1024
/** Lo más largo de Google que se le muestra a la persona. Si es más, no se contesta. */
const MAX_PREGUNTA = 10_000
export async function leerHasta(r: Response, tope: number): Promise<Buffer> {
  const p: Uint8Array[] = []
  let n = 0
  if (r.body)
    for await (const x of r.body as unknown as AsyncIterable<Uint8Array>) {
      n += x.length
      // al salir del recorrido se corta la descarga
      if (n > tope) throw new FallaGoogle('grande')
      p.push(x)
    }
  return Buffer.concat(p)
}
/** La respuesta viene como JSON o como eventos (renglones «data:»). */
function respuesta(t: string): { result?: any; error?: { code?: unknown; message?: unknown } } | null {
  const trozos = /^\s*\{/.test(t) ? [t] : t.split(/\r?\n\r?\n/).map((e) => e.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).join('\n'))
  for (const x of trozos)
    try {
      const y = JSON.parse(x)
      if (y && typeof y === 'object' && ('result' in y || 'error' in y)) return y
    } catch {}
  return null
}
function queFue(estado: number, dice: string): Falla {
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used in project/.test(dice)) return 'apagado'
  if (estado === 429 || /RESOURCE_EXHAUSTED|rateLimitExceeded|quota exceeded/i.test(dice)) return 'mucho'
  if (estado === 403 || /PERMISSION_DENIED|insufficient.{0,20}(scope|permission)|administrator has blocked/i.test(dice)) return 'permiso'
  if (estado === 404 || estado === 410 || /NOT_FOUND|not found/i.test(dice)) return 'noesta'
  return 'otro'
}
/** Lo que pregunta Google, solo si es la aprobación de siempre y se puede contestar «una vez». */
function aprobacion(r: any): PideGoogle {
  const pedidos = r?.inputRequests && typeof r.inputRequests === 'object' ? Object.keys(r.inputRequests) : []
  const p = r?.inputRequests?.approval_choice?.params
  const campos = p?.requestedSchema?.properties
  const e = campos?.approval_choice
  const conocida = pedidos.length === 1 && r.inputRequests.approval_choice?.method === 'elicitation/create' && p?.mode === 'form' && campos && Object.keys(campos).length === 1
  const dice = limpio(String(p?.message ?? '')).replace(/\*\*/g, '').trim()
  const pregunta = limpio(String(e?.title ?? '')).trim()
  if (!conocida || !Array.isArray(e?.enum) || !e.enum.includes('ALLOW_ONCE') || typeof r.requestState !== 'string' || !(dice || pregunta) || dice.length + pregunta.length > MAX_PREGUNTA) throw new FallaGoogle('pregunta')
  return { dice, pregunta }
}
/** `null`: Google no aceptó el pase (hay que renovarlo). */
export async function pedirGoogle(pedir: typeof fetch, pase: string, s: ServicioGoogle, que: string, args: Record<string, unknown>, aprobar: Aprobar, o: Pedido = {}): Promise<{ dio: any } | null> {
  const { host, lee, escribe } = SERVIDORES[s]
  const cambia = escribe.includes(que)
  if (!cambia && !lee.includes(que)) throw new FallaGoogle('otro')
  // lo que se muestra, lo que se aprueba y lo que se repite es esto mismo
  const pedido = JSON.stringify(args)
  let contesta: Record<string, unknown> = {}
  for (let n = 1; n <= 3; n++) {
    let r: Response
    let dice: string
    try {
      r = await pedir(`https://${host}.googleapis.com/mcp/v1`, {
        method: 'POST',
        headers: { authorization: `Bearer ${pase}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': VERSION, 'accept-language': HABLA[idiomaActual()] },
        body: JSON.stringify({ jsonrpc: '2.0', id: n, method: 'tools/call', params: { name: que, arguments: JSON.parse(pedido), ...contesta, _meta: META } }),
        redirect: 'error',
        signal: AbortSignal.timeout(60_000),
      })
      dice = (await leerHasta(r, o.tope ?? TOPE)).toString('utf8')
    } catch (e) {
      if (e instanceof FallaGoogle) throw e
      // sin llegar a conectarse no se hizo nada; si se cortó después, no se sabe
      const sinLlegar = /^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ENETUNREACH)$/.test(String((e as { cause?: { code?: unknown } }).cause?.code))
      throw new FallaGoogle(cambia && !sinLlegar ? 'duda' : 'red')
    }
    if (r.status === 401) return null
    const y = respuesta(dice)
    if (!r.ok || !y || y.error) throw new FallaGoogle(cambia && (r.status >= 500 || (r.ok && !y)) ? 'duda' : queFue(r.status, dice))
    const x = y.result
    if (x?.resultType === 'input_required') {
      await aprobar(aprobacion(x), o.muestra)
      contesta = { requestState: x.requestState, inputResponses: { approval_choice: { action: 'accept', content: { approval_choice: 'ALLOW_ONCE' } } } }
      continue
    }
    const texto = lista(x?.content).map((c) => (c?.type === 'text' ? String(c.text) : '')).join('\n')
    if (x?.isError) throw new FallaGoogle(queFue(0, texto))
    if (x?.structuredContent) return { dio: x.structuredContent }
    try {
      return { dio: JSON.parse(texto || '{}') ?? {} }
    } catch {
      // lo que se escribe no necesita leer la respuesta: Google dijo que resultó
      if (cambia) return { dio: {} }
      throw new FallaGoogle('otro')
    }
  }
  throw new FallaGoogle('pregunta')
}
const lista = (x: unknown): any[] => (Array.isArray(x) ? x : [])

// ---------- Gmail ----------

const fecha = (m: any) => {
  const d = new Date(Number(m?.internalDate) || String(m?.date ?? ''))
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 16).replace('T', ' ')
}
/** El buzón de Gmail, con la misma forma que el de IMAP (correo.ts). Este servidor no deja bajar adjuntos. */
export function gmail(api: Api, direccion: string): Buzon {
  const mensaje = async (id: unknown, messageFormat: string) => {
    if (typeof id !== 'string' || !/^[\w-]{8,64}$/.test(id)) throw new NoSirve('Ese id de correo no existe: usa uno de los que entrega la búsqueda.')
    return api('correo', 'get_message', { messageId: id, messageFormat })
  }
  const todas = (m: any): string[] => [m.sender, ...lista(m.toRecipients), ...lista(m.ccRecipients)].map(String)
  /** «Luis <luis@taller.cl>», si viene su nombre */
  const quien = (m: any, d: unknown) => {
    const n = lista(m.addressDisplayNames).find((x) => x?.emailAddress === d)?.displayName
    return renglon(n ? `${n} <${d}>` : d, 300)
  }
  const varios = (m: any, l: unknown) => renglon(lista(l).slice(0, 50).map((d) => quien(m, d)).join(', '), 2000)
  const sale = (m: Mensaje) => ({ to: m.para, ...(m.cc.length ? { cc: m.cc } : {}), ...(m.cco.length ? { bcc: m.cco } : {}), subject: m.asunto, body: m.texto, ...(m.responde?.hilo ? { replyToMessageId: m.responde.hilo } : {}) })
  return {
    direccion,
    sinAdjuntos: true,
    async buscar(q) {
      const segundos = (d?: string) => (d ? Math.floor(Date.parse(`${d}T00:00:00Z`) / 1000) : undefined)
      // las palabras van sin los signos con que Gmail arma búsquedas
      const pl = (x?: string) => (x ?? '').replace(/["(){}\\]/g, ' ').trim()
      const query = [q.donde === 'enviados' ? 'in:sent' : q.donde === 'todos' ? '' : 'in:inbox', pl(q.texto), pl(q.de) && `from:(${pl(q.de)})`, pl(q.asunto) && `subject:(${pl(q.asunto)})`, q.desde && `after:${segundos(q.desde)}`, q.hasta && `before:${segundos(q.hasta)}`, q.sinLeer && 'is:unread'].filter(Boolean).join(' ')
      const r = await api('correo', 'search_threads', { query, pageSize: Math.min(Math.max(q.cuantos ?? 10, 1), 25), view: 'THREAD_VIEW_MINIMAL' })
      // entrega conversaciones: se muestran sus correos, sin los borradores (no se pueden abrir)
      const correos: Resumen[] = lista(r.threads).flatMap((h) => lista(h?.messages)).filter((m) => /^[\w-]{8,64}$/.test(m?.id) && !lista(m.labelIds).includes('DRAFT')).map((m) => ({ id: m.id, fecha: fecha(m), de: quien(m, m.sender), para: varios(m, m.toRecipients), asunto: renglon(m.subject), sinLeer: lista(m.labelIds).includes('UNREAD'), adjuntos: 0 }))
      const ocultos = lista(r.omittedContent?.omittedReasonCounts).reduce((n, x) => n + (Number(x?.omittedCount) || 0), 0)
      return { total: null, correos: correos.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 50), ...(ocultos ? { ocultos } : {}) }
    },
    async leer(id) {
      const m = await mensaje(id, 'PLAIN_TEXT')
      const html = m.plaintextBody ? '' : String((await mensaje(id, 'FULL_CONTENT')).htmlBody ?? '')
      const texto = m.plaintextBody ? String(m.plaintextBody).slice(0, 400_000) : deHtml(html.slice(0, 400_000))
      return { fecha: fecha(m), de: quien(m, m.sender), responderA: '', para: varios(m, m.toRecipients), cc: varios(m, m.ccRecipients), asunto: renglon(m.subject), ...recortar(parrafos(texto)), adjuntos: lista(m.attachments).slice(0, 100).map((a, k) => ({ n: k + 1, nombre: renglon(a?.filename, 150) || renglon(a?.mimeType, 80), tipo: renglon(a?.mimeType, 80), tamano: 0 })) }
    },
    async hilo(id) {
      const m = await mensaje(id, 'MINIMAL')
      return { asunto: renglon(m.subject), messageId: '', de: todas(m).join(', '), hilo: id as string }
    },
    async guardar() {
      throw new NoSirve(SIN_ADJUNTOS)
    },
    async borrador(m) {
      await api('correo', 'create_draft', sale(m), { muestra: { mensaje: m, borrador: true } })
    },
    async enviar(m) {
      await api('correo', 'send_message', sale(m), { muestra: { mensaje: m } })
      return { rechazadas: [] }
    },
  }
}
export const SIN_ADJUNTOS = 'Con esta cuenta de Google los adjuntos no se pueden bajar. La persona puede conectar el mismo Gmail con una contraseña de aplicación («Tus cuentas»), y ahí sí.'

// ---------- la agenda ----------

export interface Evento { titulo: string; inicio: string; fin: string; /** zona de los horarios; vacía si es de día entero */ zona: string; lugar: string; descripcion: string; invitados: string[] }
export interface Cita { inicio: string; fin: string; titulo: string; lugar: string; descripcion: string; organiza: string; invitados: string[] }
/** `desde` y `hasta`: días, a la hora de esa zona. */
export async function verAgenda(api: Api, q: { desde: string; hasta: string; texto: string; zona: string }): Promise<Cita[]> {
  const r = await api('agenda', 'list_events', { startTime: `${q.desde}T00:00:00`, endTime: `${q.hasta}T00:00:00`, timeZone: q.zona, orderBy: 'startTime', pageSize: 50, ...(q.texto ? { fullText: q.texto } : {}) })
  const cuando = (x: { dateTime?: unknown; date?: unknown } | undefined) => renglon(x?.dateTime || x?.date, 40)
  return lista(r.events).filter((e) => e && e.status !== 'cancelled').map((e) => ({ inicio: cuando(e.start), fin: cuando(e.end), titulo: renglon(e.summary), lugar: renglon(e.location), descripcion: parrafos(deHtml(String(e.description ?? '').slice(0, 20_000))).slice(0, 1000), organiza: renglon(e.organizer?.email), invitados: lista(e.attendees).slice(0, 50).map((a) => renglon(a?.email, 254)) }))
}
/** `fin`: en los de día entero, el día siguiente al último. */
export async function crearEvento(api: Api, e: Evento, fin: string): Promise<void> {
  // la agenda de Google muestra la descripción como página: así se ve igual a lo que la persona aprobó
  const plano = e.descripcion.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  await api('agenda', 'create_event', { summary: e.titulo, ...(e.zona ? { startTime: `${e.inicio}:00`, endTime: `${fin}:00`, timeZone: e.zona } : { startTime: `${e.inicio}T00:00:00`, endTime: `${fin}T00:00:00`, allDay: true }), ...(e.lugar ? { location: e.lugar } : {}), ...(plano ? { description: plano } : {}), ...(e.invitados.length ? { attendees: e.invitados.map((email) => ({ email })) } : {}), notificationLevel: e.invitados.length ? 'ALL' : 'NONE' }, { muestra: { accion: { que: 'evento', ...e } } })
}

// ---------- Drive (solo leer) ----------

const DE_GOOGLE = 'application/vnd.google-apps.'
const OOXML = 'application/vnd.openxmlformats-officedocument.'
/** Los documentos propios de Google no son archivos: para guardarlos se piden convertidos, de Office. */
const CONVIERTE: Record<string, { tipo: string; ext: string }> = {
  document: { tipo: `${OOXML}wordprocessingml.document`, ext: '.docx' },
  spreadsheet: { tipo: `${OOXML}spreadsheetml.sheet`, ext: '.xlsx' },
  presentation: { tipo: `${OOXML}presentationml.presentation`, ext: '.pptx' },
  drawing: { tipo: 'image/png', ext: '.png' },
}
const EXT: Record<string, string> = { 'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg', 'text/plain': '.txt', 'text/csv': '.csv' }
/** El id de un archivo, suelto o dentro de su enlace. */
export function idDeArchivo(x: unknown): string {
  const s = String(x ?? '').trim()
  const id = /^https:\/\/(?:docs|drive)\.google\.com\/(?:[^?#]*\/d\/|open\?id=)([\w-]{10,200})(?:[/?#&]|$)/.exec(s)?.[1] ?? s
  if (!/^[\w-]{10,200}$/.test(id)) throw new NoSirve('Ese archivo no existe: usa el id que entrega «drive_buscar» o su enlace de Google.')
  return id
}
export async function buscarDrive(api: Api, texto: string, cuantos: number): Promise<{ id: string; nombre: string; tipo: string; cambio: string; tamano: number }[]> {
  // el servidor solo explica cómo escribir una comilla dentro del texto: la barra se saca
  const t = texto.replace(/\\/g, ' ').replace(/'/g, "\\'").trim()
  const r = await api('drive', 'search_files', { query: `trashed = false${t ? ` and (title contains '${t}' or fullText contains '${t}')` : ''}`, ...(t ? {} : { orderBy: 'modifiedTime desc' }), pageSize: Math.min(Math.max(cuantos, 1), 25), excludeContentSnippets: true })
  return lista(r.files).filter((f) => /^[\w-]{10,200}$/.test(f?.id)).map((f) => ({ id: f.id, nombre: renglon(f.title), tipo: renglon(String(f.mimeType).replace(DE_GOOGLE, 'Google '), 100), cambio: renglon(f.modifiedTime, 11).slice(0, 10), tamano: Number(f.fileSize) || 0 }))
}
export async function leerDrive(api: Api, archivo: unknown): Promise<{ nombre: string; texto: string; recortado: boolean }> {
  const f = await api('drive', 'read_file_content', { fileId: idDeArchivo(archivo) })
  return { nombre: renglon(f.title), ...recortar(parrafos(String(f.fileContent ?? '').slice(0, 400_000))) }
}
export async function guardarDrive(api: Api, archivo: unknown, dir: string, destino: string): Promise<{ archivo: string; tamano: number }> {
  const fileId = idDeArchivo(archivo)
  const f = await api('drive', 'get_file_metadata', { fileId, excludeContentSnippets: true })
  const tipo = String(f.mimeType ?? '')
  const propio = tipo.startsWith(DE_GOOGLE) ? tipo.slice(DE_GOOGLE.length) : ''
  const convierte = propio && Object.hasOwn(CONVIERTE, propio) ? CONVIERTE[propio]! : null
  if (propio && !convierte) throw new NoSirve('Eso no es un archivo que se pueda guardar (es una carpeta, un acceso directo u otra cosa de Google).')
  if (Number(f.fileSize) > MAX_ADJUNTO) throw new FallaGoogle('grande')
  const nombre0 = renglon(f.title)
  const ext = convierte?.ext ?? EXT[tipo]
  // «Presupuesto» (un documento de Google o un PDF sin su terminación) queda como «Presupuesto.docx»
  const nombre = ext && !nombre0.toLowerCase().endsWith(ext) && (convierte || !/\.\w{1,5}$/.test(nombre0)) ? `${nombre0.slice(0, 90)}${ext}` : nombre0
  return guardarBajado(dir, destino, nombre, async () => {
    // viene en base64: pesa un tercio más
    const b = Buffer.from(String((await api('drive', 'download_file_content', { fileId, ...(convierte ? { exportMimeType: convierte.tipo } : {}) }, { tope: Math.ceil(MAX_ADJUNTO * 1.4) + 10_000 })).content ?? ''), 'base64')
    if (b.length > MAX_ADJUNTO) throw new FallaGoogle('grande')
    return b
  })
}

// ---------- Planillas ----------

export type Celda = string | number | boolean
const enA1 = (hoja: string, rango = '') => `'${hoja.replace(/'/g, "''")}'${rango ? `!${rango}` : ''}`
export async function fichaPlanilla(api: Api, planilla: unknown, hoja: unknown): Promise<{ id: string; nombre: string; hoja: string; hojas: string[]; filas: number }> {
  const id = idDeArchivo(planilla)
  const { content: r = {} } = await api('planillas', 'get_spreadsheet', { spreadsheetId: id, fields: ['properties.title', 'sheets.properties.title', 'sheets.properties.gridProperties.rowCount'] })
  const todas = lista(r.sheets).map((s) => ({ titulo: String(s?.properties?.title ?? ''), filas: Number(s?.properties?.gridProperties?.rowCount) || 0 })).filter((s) => s.titulo)
  const esta = hoja === undefined || hoja === null || hoja === '' ? todas[0] : todas.find((s) => s.titulo === hoja)
  if (!esta) throw new NoSirve('Esa hoja no existe en la planilla. Sin «hoja» se usa la primera, y al leerla se dice cuáles hay.')
  return { id, nombre: renglon(r.properties?.title), hoja: esta.titulo, hojas: todas.map((s) => renglon(s.titulo, 100)).slice(0, 50), filas: esta.filas }
}
/** Sin rango, la hoja entera. */
export async function leerPlanilla(api: Api, id: string, hoja: string, rango: string): Promise<string[][]> {
  const r = await api('planillas', 'get_values', { spreadsheetId: id, range: enA1(hoja, rango) })
  return lista(r.values).map((f) => lista(f).map((c) => String(c ?? '')))
}
/** Escribe en ese rango o, con `agrega`, en filas nuevas después de esa celda. */
export async function escribirPlanilla(api: Api, a: Extract<Accion, { que: 'planilla' }>, agrega: string): Promise<void> {
  await api('planillas', agrega ? 'append_values' : 'update_values', { spreadsheetId: a.id, range: enA1(a.hoja, agrega || a.rango), values: a.filas }, { muestra: { accion: a } })
}
/** Un pedido chico a cada servicio, para saber si está encendido y con permiso. Planillas no tiene uno sin abrir una. */
export async function probarGoogle(api: Api, p: PermisosGoogle): Promise<void> {
  if (p.correo) await api('correo', 'list_labels', {})
  if (p.agenda) await api('agenda', 'list_events', { pageSize: 1 })
  if (p.drive) await api('drive', 'search_files', { pageSize: 1, excludeContentSnippets: true })
}
