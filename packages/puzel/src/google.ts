/**
 * Gmail, Calendar, Drive y Planillas de la persona, con un cliente que ella crea en SU Google Cloud: no hay servidor de
 * Puzel en medio. Aquí está el permiso (OAuth para programas de escritorio, con PKCE) y lo que se pide a cada servicio;
 * qué puede hacer la IA lo decide google-herramientas.ts. No hay cómo borrar ni compartir.
 *
 * Fuentes, revisadas el 23-dic-2026: developers.google.com/identity/protocols/oauth2/native-app (entrar, renovar,
 * revocar), support.google.com/cloud/answer/15544987 (modo Personal) y la referencia REST de Gmail v1, Calendar v3,
 * Drive v3 y Sheets v4 en developers.google.com/workspace.
 */
import { t as tr } from './idioma'
import { armado, deHtml, guardarBajado, MAX_ADJUNTO, NoSirve, parrafos, recortar, renglon, type Adjunto, type Buzon, type Resumen } from './correo'

// ---------- el cliente y los permisos ----------

export interface ClienteGoogle { id: string; secreto?: string; proyecto?: string }
export type ServicioGoogle = 'correo' | 'agenda' | 'drive' | 'planillas'
export type PermisosGoogle = Partial<Record<ServicioGoogle, 'leer' | 'escribir'>>
const A = 'https://www.googleapis.com/auth/'
/** Lo mínimo para cada cosa. De la agenda, solo la propia; de Drive, solo leer. */
const ALCANCES: Record<ServicioGoogle, { leer: string[]; escribir?: string[] }> = {
  correo: { leer: [`${A}gmail.readonly`], escribir: [`${A}gmail.readonly`, `${A}gmail.compose`] },
  agenda: { leer: [`${A}calendar.events.owned.readonly`], escribir: [`${A}calendar.events.owned`] },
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

/** Qué falló, sin repetir lo que dijo el servidor. */
export class FallaGoogle extends Error {
  constructor(readonly que: 'entrar' | 'apagado' | 'permiso' | 'noesta' | 'mucho' | 'red' | 'grande' | 'otro') {
    super(tr(`google.falla.${que}`))
  }
}
export interface Pedido { json?: unknown; metodo?: 'PUT'; tope?: number }
/** Una petición con el pase puesto (servicios-cuentas.ts lo pone y lo renueva). */
export type Api = (url: string, o?: Pedido) => Promise<Buffer>

/** Los únicos servidores que reciben el pase. */
const HOSTS = /^https:\/\/(gmail|www|sheets)\.googleapis\.com\//
const TOPE = 8 * 1024 * 1024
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
/** `null`: Google no aceptó el pase (hay que renovarlo). */
export async function pedirGoogle(pedir: typeof fetch, pase: string, url: string, o: Pedido = {}): Promise<Buffer | null> {
  if (!HOSTS.test(url)) throw new FallaGoogle('otro')
  let r: Response
  try {
    r = await pedir(url, { method: o.metodo ?? (o.json === undefined ? 'GET' : 'POST'), headers: { authorization: `Bearer ${pase}`, ...(o.json === undefined ? {} : { 'content-type': 'application/json' }) }, ...(o.json === undefined ? {} : { body: JSON.stringify(o.json) }), redirect: 'error', signal: AbortSignal.timeout(60_000) })
    if (r.ok) return await leerHasta(r, o.tope ?? TOPE)
  } catch (e) {
    throw e instanceof FallaGoogle ? e : new FallaGoogle('red')
  }
  const dice = (await leerHasta(r, 100_000).catch(() => Buffer.alloc(0))).toString('utf8')
  if (r.status === 401) return null
  if (/accessNotConfigured|SERVICE_DISABLED/.test(dice)) throw new FallaGoogle('apagado')
  if (r.status === 429 || /rateLimitExceeded|userRateLimitExceeded/i.test(dice)) throw new FallaGoogle('mucho')
  throw new FallaGoogle(r.status === 403 ? 'permiso' : r.status === 404 || r.status === 410 ? 'noesta' : 'otro')
}
const json = async (api: Api, url: string, o?: Pedido): Promise<any> => {
  try {
    return JSON.parse((await api(url, o)).toString('utf8') || '{}') ?? {}
  } catch (e) {
    throw e instanceof SyntaxError ? new FallaGoogle('otro') : e
  }
}
const con = (url: string, x: Record<string, string | number | undefined>) => `${url}?${new URLSearchParams(Object.entries(x).filter((e): e is [string, string | number] => e[1] !== undefined && e[1] !== '').map(([k, v]) => [k, String(v)]))}`
const lista = (x: unknown): any[] => (Array.isArray(x) ? x : [])

// ---------- Gmail ----------

const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me'
interface Parte { mimeType?: string; filename?: string; headers?: { name?: string; value?: string }[]; body?: { size?: number; data?: string; attachmentId?: string }; parts?: Parte[] }
const cabeza = (p: Parte | undefined, n: string) => String(lista(p?.headers).find((h) => String(h?.name).toLowerCase() === n)?.value ?? '')
const fecha = (ms: unknown) => (Number(ms) > 0 ? new Date(Number(ms)).toISOString().slice(0, 16).replace('T', ' ') : '')
function partes(raiz: Parte | undefined) {
  const r: { adjuntos: (Adjunto & { body: NonNullable<Parte['body']> })[]; plano?: Parte; html?: Parte } = { adjuntos: [] }
  let vistas = 0
  const ver = (x: Parte, hondo: number) => {
    if (!x || typeof x !== 'object' || hondo > 20 || ++vistas > 300) return
    if (lista(x.parts).length) return lista(x.parts).forEach((y) => ver(y, hondo + 1))
    const tipo = String(x.mimeType ?? '').toLowerCase()
    if (x.filename || !tipo.startsWith('text/')) {
      if (tipo && !tipo.startsWith('multipart/')) r.adjuntos.push({ n: r.adjuntos.length + 1, nombre: renglon(x.filename, 150) || tipo, tipo: renglon(tipo, 80), tamano: Number(x.body?.size) || 0, body: x.body ?? {} })
    } else if (tipo === 'text/html') r.html ??= x
    else r.plano ??= x
  }
  if (raiz) ver(raiz, 0)
  return r
}
/** El buzón de Gmail, con la misma forma que el de IMAP (correo.ts). */
export function gmail(api: Api, direccion: string): Buzon {
  const mensaje = async (id: unknown, x: Record<string, string>) => {
    if (typeof id !== 'string' || !/^[0-9a-f]{8,32}$/.test(id)) throw new NoSirve('Ese id de correo no existe: usa uno de los que entrega la búsqueda.')
    return json(api, con(`${GMAIL}/messages/${id}`, x), { tope: 20 * 1024 * 1024 })
  }
  const crudo = async (m: Parameters<typeof armado>[0]) => ({ raw: (await armado(m, true)).crudo.toString('base64url'), ...(m.responde?.hilo ? { threadId: m.responde.hilo } : {}) })
  return {
    direccion,
    async buscar(q) {
      const segundos = (d?: string) => (d ? Math.floor(Date.parse(`${d}T00:00:00Z`) / 1000) : undefined)
      // las palabras van sin los signos con que Gmail arma búsquedas
      const pl = (x?: string) => (x ?? '').replace(/["(){}\\]/g, ' ').trim()
      const busca = [q.donde === 'enviados' ? 'in:sent' : q.donde === 'todos' ? '' : 'in:inbox', pl(q.texto), pl(q.de) && `from:(${pl(q.de)})`, pl(q.asunto) && `subject:(${pl(q.asunto)})`, q.desde && `after:${segundos(q.desde)}`, q.hasta && `before:${segundos(q.hasta)}`, q.sinLeer && 'is:unread'].filter(Boolean).join(' ')
      const r = await json(api, con(`${GMAIL}/messages`, { q: busca, maxResults: Math.min(Math.max(q.cuantos ?? 10, 1), 25) }))
      const correos: Resumen[] = []
      for (const x of lista(r.messages).slice(0, 25)) {
        const m = await mensaje(x?.id, { format: 'full', fields: 'id,labelIds,internalDate,payload(headers,mimeType,filename,parts(mimeType,filename,parts(mimeType,filename,parts(mimeType,filename))))' })
        correos.push({ id: x.id, fecha: fecha(m.internalDate), de: renglon(cabeza(m.payload, 'from')), para: renglon(cabeza(m.payload, 'to')), asunto: renglon(cabeza(m.payload, 'subject')), sinLeer: lista(m.labelIds).includes('UNREAD'), adjuntos: partes(m.payload).adjuntos.length })
      }
      return { total: null, correos }
    },
    async leer(id) {
      const m = await mensaje(id, { format: 'full' })
      const p = partes(m.payload)
      let texto = ''
      for (const [x, como] of [[p.plano, (s: string) => s], [p.html, deHtml]] as const)
        if (!texto && x) texto = parrafos(como((await adjunto(api, id as string, x.body ?? {}, TOPE)).toString('utf8').slice(0, 400_000)))
      const c = (n: string) => renglon(cabeza(m.payload, n), 2000)
      return { fecha: fecha(m.internalDate), de: c('from'), responderA: c('reply-to'), para: c('to'), cc: c('cc'), asunto: renglon(cabeza(m.payload, 'subject')), ...recortar(texto), adjuntos: p.adjuntos.map(({ body: _, ...a }) => a) }
    },
    async hilo(id) {
      const m = await mensaje(id, { format: 'full', fields: 'threadId,payload/headers' })
      const c = (n: string) => cabeza(m.payload, n)
      const ref = c('message-id').trim()
      return { asunto: renglon(c('subject')), messageId: /^<[\x21-\x3b\x3d\x3f-\x7e]{1,500}>$/.test(ref) ? ref : '', de: [c('from'), c('reply-to'), c('to'), c('cc')].join(', '), ...(/^[0-9a-f]{8,32}$/.test(m.threadId) ? { hilo: m.threadId as string } : {}) }
    },
    async guardar(x) {
      const m = await mensaje(x.id, { format: 'full' })
      const a = partes(m.payload).adjuntos.find((y) => y.n === x.n)
      if (!a) throw new NoSirve('Ese correo no tiene ese adjunto: mira sus números al leerlo.')
      if (a.tamano > MAX_ADJUNTO) throw new FallaGoogle('grande')
      return guardarBajado(x.dir, x.archivo, a.nombre, () => adjunto(api, x.id as string, a.body, MAX_ADJUNTO))
    },
    async borrador(m) {
      await json(api, `${GMAIL}/drafts`, { json: { message: await crudo(m) } })
    },
    async enviar(m) {
      await json(api, `${GMAIL}/messages/send`, { json: await crudo(m) })
      return { rechazadas: [] }
    },
  }
}
/** Una parte de un correo: viene ahí mismo o se pide aparte, en base64 dentro de un JSON (pesa un tercio más). */
async function adjunto(api: Api, id: string, body: NonNullable<Parte['body']>, tope: number): Promise<Buffer> {
  const data = body.data ?? (typeof body.attachmentId === 'string' ? (await json(api, `${GMAIL}/messages/${id}/attachments/${encodeURIComponent(body.attachmentId)}`, { tope: Math.ceil(tope * 1.4) + 1000 })).data : '')
  const b = Buffer.from(String(data ?? ''), 'base64url')
  if (b.length > tope) throw new FallaGoogle('grande')
  return b
}

// ---------- la agenda ----------

export interface Evento { titulo: string; inicio: string; fin: string; /** zona de los horarios; vacía si es de día entero */ zona: string; lugar: string; descripcion: string; invitados: string[] }
export interface Cita { inicio: string; fin: string; titulo: string; lugar: string; descripcion: string; organiza: string; invitados: string[] }
const AGENDA = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
export async function verAgenda(api: Api, q: { desde: Date; hasta: Date; texto: string; zona: string }): Promise<Cita[]> {
  const r = await json(api, con(AGENDA, { timeMin: q.desde.toISOString(), timeMax: q.hasta.toISOString(), timeZone: q.zona, singleEvents: 'true', orderBy: 'startTime', maxResults: 50, q: q.texto }))
  const cuando = (x: { dateTime?: unknown; date?: unknown } | undefined) => renglon(x?.dateTime ?? x?.date, 40)
  return lista(r.items).filter((e) => e && e.status !== 'cancelled').map((e) => ({ inicio: cuando(e.start), fin: cuando(e.end), titulo: renglon(e.summary), lugar: renglon(e.location), descripcion: parrafos(deHtml(String(e.description ?? '').slice(0, 20_000))).slice(0, 1000), organiza: renglon(e.organizer?.email), invitados: lista(e.attendees).slice(0, 50).map((a) => renglon(a?.email, 254)) }))
}
export async function crearEvento(api: Api, e: Evento): Promise<void> {
  const cuando = (x: string) => (e.zona ? { dateTime: `${x}:00`, timeZone: e.zona } : { date: x })
  // la agenda de Google muestra la descripción como página: así se ve igual a lo que la persona aprobó
  const plano = e.descripcion.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)
  await json(api, `${AGENDA}?sendUpdates=${e.invitados.length ? 'all' : 'none'}`, { json: { summary: e.titulo, start: cuando(e.inicio), end: cuando(e.fin), ...(e.lugar ? { location: e.lugar } : {}), ...(plano ? { description: plano } : {}), ...(e.invitados.length ? { attendees: e.invitados.map((email) => ({ email })) } : {}) } })
}

// ---------- Drive (solo leer) ----------

const DRIVE = 'https://www.googleapis.com/drive/v3/files'
const DE_GOOGLE = 'application/vnd.google-apps.'
const OOXML = 'application/vnd.openxmlformats-officedocument.'
/** Los documentos propios de Google no son archivos: se piden convertidos, como texto para leer o de Office para guardar. */
const CONVIERTE: Record<string, { texto?: string; tipo: string; ext: string }> = {
  document: { texto: 'text/plain', tipo: `${OOXML}wordprocessingml.document`, ext: '.docx' },
  spreadsheet: { texto: 'text/csv', tipo: `${OOXML}spreadsheetml.sheet`, ext: '.xlsx' },
  presentation: { texto: 'text/plain', tipo: `${OOXML}presentationml.presentation`, ext: '.pptx' },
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
  const t = texto.replace(/[\\']/g, '\\$&')
  // Drive no ordena cuando busca dentro del texto
  const r = await json(api, con(DRIVE, { q: `trashed = false${t ? ` and (name contains '${t}' or fullText contains '${t}')` : ''}`, ...(t ? {} : { orderBy: 'modifiedTime desc' }), pageSize: Math.min(Math.max(cuantos, 1), 25), fields: 'files(id,name,mimeType,modifiedTime,size)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' }))
  return lista(r.files).filter((f) => /^[\w-]{10,200}$/.test(f?.id)).map((f) => ({ id: f.id, nombre: renglon(f.name), tipo: renglon(String(f.mimeType).replace(DE_GOOGLE, 'Google '), 100), cambio: renglon(f.modifiedTime, 11).slice(0, 10), tamano: Number(f.size) || 0 }))
}
async function ficha(api: Api, archivo: unknown) {
  const id = idDeArchivo(archivo)
  const f = await json(api, con(`${DRIVE}/${id}`, { fields: 'id,name,mimeType,size', supportsAllDrives: 'true' }))
  const tipo = String(f.mimeType ?? '')
  const propio = tipo.startsWith(DE_GOOGLE) ? tipo.slice(DE_GOOGLE.length) : ''
  const convierte = propio && Object.hasOwn(CONVIERTE, propio) ? CONVIERTE[propio]! : null
  if (propio && !convierte) throw new NoSirve('Eso no es un archivo que se pueda leer (es una carpeta, un acceso directo u otra cosa de Google).')
  const url = (como?: string) => (convierte ? con(`${DRIVE}/${id}/export`, { mimeType: como }) : con(`${DRIVE}/${id}`, { alt: 'media', supportsAllDrives: 'true' }))
  return { nombre: renglon(f.name), tipo, tamano: Number(f.size) || 0, convierte, url }
}
export async function leerDrive(api: Api, archivo: unknown): Promise<{ nombre: string; texto: string; recortado: boolean }> {
  const f = await ficha(api, archivo)
  if (f.convierte ? !f.convierte.texto : !/^text\/|^application\/(json|xml|yaml|x-yaml)$/.test(f.tipo)) throw new NoSirve('Ese tipo de archivo no se puede leer como texto. Guárdalo en la app con «drive_guardar» y ábrelo ahí.')
  if (f.tamano > TOPE) throw new FallaGoogle('grande')
  const t = (await api(f.url(f.convierte?.texto))).toString('utf8').slice(0, 400_000)
  return { nombre: f.nombre, ...recortar(parrafos(f.tipo === 'text/html' ? deHtml(t) : t)) }
}
export async function guardarDrive(api: Api, archivo: unknown, dir: string, destino: string): Promise<{ archivo: string; tamano: number }> {
  const f = await ficha(api, archivo)
  if (f.tamano > MAX_ADJUNTO) throw new FallaGoogle('grande')
  const ext = f.convierte?.ext ?? EXT[f.tipo]
  // «Presupuesto» (un documento de Google o un PDF sin su terminación) queda como «Presupuesto.docx»
  const nombre = ext && !f.nombre.toLowerCase().endsWith(ext) && (f.convierte || !/\.\w{1,5}$/.test(f.nombre)) ? `${f.nombre.slice(0, 90)}${ext}` : f.nombre
  return guardarBajado(dir, destino, nombre, () => api(f.url(f.convierte?.tipo), { tope: MAX_ADJUNTO }))
}

// ---------- Planillas ----------

const HOJAS = 'https://sheets.googleapis.com/v4/spreadsheets'
export type Celda = string | number | boolean
const enA1 = (hoja: string, rango = '') => encodeURIComponent(`'${hoja.replace(/'/g, "''")}'${rango ? `!${rango}` : ''}`)
export async function fichaPlanilla(api: Api, planilla: unknown, hoja: unknown): Promise<{ id: string; nombre: string; hoja: string; hojas: string[]; filas: number }> {
  const id = idDeArchivo(planilla)
  const r = await json(api, con(`${HOJAS}/${id}`, { fields: 'properties.title,sheets.properties(title,gridProperties.rowCount)' }))
  const todas = lista(r.sheets).map((s) => ({ titulo: String(s?.properties?.title ?? ''), filas: Number(s?.properties?.gridProperties?.rowCount) || 0 })).filter((s) => s.titulo)
  const esta = hoja === undefined || hoja === null || hoja === '' ? todas[0] : todas.find((s) => s.titulo === hoja)
  if (!esta) throw new NoSirve('Esa hoja no existe en la planilla. Sin «hoja» se usa la primera, y al leerla se dice cuáles hay.')
  return { id, nombre: renglon(r.properties?.title), hoja: esta.titulo, hojas: todas.map((s) => renglon(s.titulo, 100)).slice(0, 50), filas: esta.filas }
}
export async function leerPlanilla(api: Api, id: string, hoja: string, rango: string): Promise<string[][]> {
  const r = await json(api, `${HOJAS}/${id}/values/${enA1(hoja, rango)}`)
  return lista(r.values).map((f) => lista(f).map((c) => String(c ?? '')))
}
/** «RAW»: lo que parece fórmula queda como texto. Una fórmula podría mandar datos afuera (IMPORTDATA, IMAGE…). */
export async function escribirPlanilla(api: Api, id: string, hoja: string, rango: string, values: Celda[][]): Promise<void> {
  if (rango) await json(api, `${HOJAS}/${id}/values/${enA1(hoja, rango)}?valueInputOption=RAW`, { metodo: 'PUT', json: { values } })
  else await json(api, `${HOJAS}/${id}/values/${enA1(hoja)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { json: { values } })
}
/** Un pedido chico a cada servicio, para saber si está encendido y con permiso. Planillas no tiene uno sin abrir una. */
export async function probarGoogle(api: Api, p: PermisosGoogle): Promise<void> {
  if (p.correo) await api(`${GMAIL}/profile`)
  if (p.agenda) await api(con(AGENDA, { maxResults: 1 }))
  if (p.drive) await api(con(DRIVE, { pageSize: 1, fields: 'files(id)' }))
}
