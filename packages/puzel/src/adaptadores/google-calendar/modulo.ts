/**
 * Google Calendar (https://developers.google.com/workspace/calendar/api/v3/reference/events): crear citas y ver las que
 * vienen. Lo agregó Puzel desde la Tienda de conexiones. Va en el servidor de tu app: la llave nunca debe llegar al
 * navegador.
 *
 *   import { crearEvento, listarEventos } from './conexiones/calendario.ts'
 *   await crearEvento({ titulo: 'Corte de pelo: Ana', inicio: '2026-12-22T10:00:00-03:00', fin: '2026-12-22T10:30:00-03:00' })
 *   const proximas = await listarEventos({ desde: new Date() })
 *
 * Entra con una «cuenta de servicio» de Google (un usuario para tu app): firma un JWT con su llave (RS256, node:crypto) y
 * lo cambia por un permiso de una hora (https://developers.google.com/identity/protocols/oauth2/service-account#httprest).
 * La cuenta solo ve los calendarios que compartes con su correo, con permiso para hacer cambios.
 * Una cuenta de servicio NO puede poner invitados en los eventos (Google pide «delegación de todo el dominio», solo para
 * Google Workspace): por eso aquí no hay invitados. Pon el nombre o el correo del cliente en el título o la descripción.
 *
 * Claves en .env: GOOGLE_CUENTA_SERVICIO_CORREO y GOOGLE_CUENTA_SERVICIO_LLAVE (las mismas de Google Sheets si ya las
 * tienes: client_email y private_key del archivo JSON, la llave en UNA línea con \n y entre comillas dobles), y
 * GOOGLE_CALENDARIO_ID (el id del calendario; el principal de una persona suele ser su correo de Gmail).
 * Límites (revisado 2026-12-21, https://developers.google.com/workspace/calendar/api/guides/quota): sin costo en el
 * nivel normal; 600 pedidos por minuto por usuario y 10.000 por proyecto. Al pasarse responde 403 o 429: espera y reintenta.
 */
import { createHash, createPrivateKey, sign } from 'node:crypto'

type Env = Record<string, string | undefined>

const ALCANCE = 'https://www.googleapis.com/auth/calendar.events'
const COMPARTE = 'comparte el calendario con el correo de la cuenta de servicio (en Google Calendar: «Configuración y uso compartido» > «Compartido con», con permiso para hacer cambios)'

/** Para probar con un servidor de mentira se acepta GOOGLE_API_URL, pero solo en este computador. */
export function direcciones(env: Env = process.env) {
  const u = env.GOOGLE_API_URL?.trim()
  if (u && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(u)) return { token: `${u}/token`, api: u }
  return { token: 'https://oauth2.googleapis.com/token', api: 'https://www.googleapis.com' }
}

function cuenta(env: Env) {
  const correo = env.GOOGLE_CUENTA_SERVICIO_CORREO?.trim()
  if (!correo) throw new Error('Google Calendar: falta GOOGLE_CUENTA_SERVICIO_CORREO en .env (es el «client_email» del archivo JSON de la llave de tu cuenta de servicio).')
  if (!/^[^\s@]+@[^\s@]+\.iam\.gserviceaccount\.com$/.test(correo)) throw new Error('Google Calendar: GOOGLE_CUENTA_SERVICIO_CORREO no parece el correo de una cuenta de servicio (termina en .iam.gserviceaccount.com).')
  const cruda = env.GOOGLE_CUENTA_SERVICIO_LLAVE
  if (!cruda?.trim()) throw new Error('Google Calendar: falta GOOGLE_CUENTA_SERVICIO_LLAVE en .env (es el «private_key» del archivo JSON de la llave, en una línea con \\n).')
  // en .env la llave va en una línea: los saltos vienen escritos como \n (dos letras) y aquí se vuelven saltos de verdad
  const pem = cruda.trim().replace(/^"|"$/g, '').replace(/\\n/g, '\n')
  let llave: ReturnType<typeof createPrivateKey>
  try {
    llave = createPrivateKey(pem)
  } catch {
    // nunca se muestra la llave: solo qué revisar
    throw new Error('Google Calendar: GOOGLE_CUENTA_SERVICIO_LLAVE no es una llave válida. Copia el «private_key» completo del archivo JSON, desde «BEGIN PRIVATE KEY» hasta «END PRIVATE KEY»\\n, entre comillas dobles.')
  }
  return { correo, llave, huella: createHash('sha256').update(pem).digest('hex').slice(0, 16) }
}

const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url')
const guardados = new Map<string, { token: string; hasta: number }>()

/** Permiso de una hora para la API (se recuerda hasta un minuto antes de vencer). */
async function permiso(env: Env): Promise<string> {
  const { correo, llave, huella } = cuenta(env)
  const d = direcciones(env)
  const id = `${d.token}|${correo}|${huella}`
  const g = guardados.get(id)
  if (g && g.hasta > Date.now()) return g.token
  const ahora = Math.floor(Date.now() / 1000)
  const sinFirma = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: correo, scope: ALCANCE, aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3600 })}`
  const jwt = `${sinFirma}.${sign('sha256', Buffer.from(sinFirma), llave).toString('base64url')}`
  const r = await fetch(d.token, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }).toString(),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string } | null
  if (!j?.access_token) {
    if (j?.error === 'invalid_grant') throw new Error('Google Calendar: Google no aceptó la llave. Revisa que la hora de este computador esté bien y que GOOGLE_CUENTA_SERVICIO_LLAVE sea del mismo archivo JSON que GOOGLE_CUENTA_SERVICIO_CORREO (si borraste esa llave en Google Cloud, crea otra).')
    if (j?.error === 'invalid_client' || j?.error === 'disabled_client' || j?.error === 'deleted_client') throw new Error('Google Calendar: la cuenta de servicio o su llave está desactivada o borrada en Google Cloud. Crea una llave nueva.')
    throw new Error(`Google Calendar: no se pudo entrar con la cuenta de servicio (${r.status}): ${j?.error ?? 'respuesta inesperada'}.`)
  }
  guardados.set(id, { token: j.access_token, hasta: Date.now() + (Math.min(j.expires_in ?? 3600, 3600) - 60) * 1000 })
  return j.access_token
}

function calendarioId(env: Env) {
  const id = env.GOOGLE_CALENDARIO_ID?.trim()
  if (!id) throw new Error('Google Calendar: falta GOOGLE_CALENDARIO_ID en .env (el id del calendario; el principal de una persona suele ser su correo de Gmail).')
  if (id === 'primary') throw new Error('Google Calendar: no uses «primary» en GOOGLE_CALENDARIO_ID: sería el calendario propio de la cuenta de servicio, que nadie ve. Pon el id del calendario que compartiste con ella.')
  if (id.length > 300 || /[\s/]/.test(id)) throw new Error('Google Calendar: GOOGLE_CALENDARIO_ID no se ve bien (suele ser un correo).')
  return id
}

interface ErrorGoogle { code?: number; message?: string; errors?: { reason?: string; domain?: string }[] }
async function pedir<T>(env: Env, metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown): Promise<T> {
  const token = await permiso(env)
  const r = await fetch(`${direcciones(env).api}/calendar/v3/calendars/${encodeURIComponent(calendarioId(env))}${ruta}`, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
    signal: AbortSignal.timeout(15_000),
  })
  const j = (await r.json().catch(() => null)) as (T & { error?: ErrorGoogle }) | null
  const e = j?.error
  const estado = typeof e?.code === 'number' ? e.code : r.status
  const razones = (e?.errors ?? []).map((x) => `${x.domain ?? ''}/${x.reason ?? ''}`).join(' ')
  const msg = e?.message ?? ''
  if (estado === 429 || (estado === 403 && /usageLimits|rateLimitExceeded|userRateLimitExceeded|quotaExceeded/.test(razones))) throw new Error('Google Calendar: llegaste al límite de pedidos (600 por minuto por usuario). Espera un rato y reintenta.')
  if (estado === 403 && /has not been used|is disabled|SERVICE_DISABLED|accessNotConfigured/i.test(`${msg} ${razones}`)) throw new Error('Google Calendar: la API de Google Calendar no está activada en tu proyecto. Actívala en Google Cloud, en «APIs y servicios» > «Biblioteca».')
  if (estado === 401 || estado === 403) throw new Error(`Google Calendar: la cuenta de servicio no tiene permiso en ese calendario: ${COMPARTE}.`)
  if (estado === 404) throw new Error(`Google Calendar: no se encontró el calendario. Revisa GOOGLE_CALENDARIO_ID y ${COMPARTE}.`)
  if (estado === 400) throw new Error(`Google Calendar: el pedido está mal (revisa las fechas): ${msg || 'sin detalle'}`)
  if (!r.ok || !j || e) throw new Error(`Google Calendar respondió con un problema (${estado}): ${msg || 'respuesta inesperada'}`)
  return j
}

export interface NuevoEvento {
  titulo: string
  /** Fecha y hora con zona (`2026-12-22T10:00:00-03:00`), un Date, o solo el día (`2026-12-22`) para todo el día. */
  inicio: string | Date
  /** Igual que inicio. Para todo el día, el día siguiente al último (Google lo cuenta sin incluir). */
  fin: string | Date
  descripcion?: string
  lugar?: string
  /** Zona horaria con nombre, por ejemplo «America/Santiago» (si no, se usa la que traen las horas). */
  zonaHoraria?: string
}
export interface Evento { id: string; titulo: string; inicio: string; fin: string; todoElDia: boolean; descripcion: string; lugar: string; enlace: string; estado: string }

const DIA = /^\d{4}-\d{2}-\d{2}$/
const CON_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/
const SIN_ZONA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/

function momento(x: string | Date, cual: string, zona?: string): { campo: { date?: string; dateTime?: string; timeZone?: string }; ms: number; dia: boolean } {
  if (x instanceof Date) {
    if (Number.isNaN(x.getTime())) throw new Error(`Google Calendar: la fecha de ${cual} no es válida.`)
    return { campo: { dateTime: x.toISOString(), ...(zona ? { timeZone: zona } : {}) }, ms: x.getTime(), dia: false }
  }
  const v = String(x ?? '').trim()
  if (DIA.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))) return { campo: { date: v }, ms: Date.parse(`${v}T00:00:00Z`), dia: true }
  // sin zona, Google exige timeZone (https://developers.google.com/workspace/calendar/api/v3/reference/events)
  if ((CON_ZONA.test(v) || (zona && SIN_ZONA.test(v))) && !Number.isNaN(Date.parse(CON_ZONA.test(v) ? v : `${v}Z`))) return { campo: { dateTime: v, ...(zona ? { timeZone: zona } : {}) }, ms: Date.parse(CON_ZONA.test(v) ? v : `${v}Z`), dia: false }
  throw new Error(`Google Calendar: la fecha de ${cual} no se entiende. Usa «2026-12-22T10:00:00-03:00» (con la zona al final), «2026-12-22» para todo el día, o pon zonaHoraria.`)
}

/** Crea una cita en el calendario compartido. No avisa a nadie por correo (sendUpdates=none). */
export async function crearEvento(e: NuevoEvento, env: Env = process.env): Promise<Evento> {
  // topes propios de Puzel (la documentación de Google no da un largo máximo)
  const titulo = e.titulo?.trim()
  if (!titulo || titulo.length > 500) throw new Error('Google Calendar: el evento necesita un título (hasta 500 letras).')
  if (e.descripcion && e.descripcion.length > 8000) throw new Error('Google Calendar: la descripción es muy larga (hasta 8.000 letras).')
  if (e.lugar && e.lugar.length > 500) throw new Error('Google Calendar: el lugar es muy largo (hasta 500 letras).')
  const zona = e.zonaHoraria?.trim()
  if (zona && !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(zona)) throw new Error('Google Calendar: zonaHoraria se escribe como «America/Santiago».')
  const ini = momento(e.inicio, 'inicio', zona)
  const fin = momento(e.fin, 'fin', zona)
  if (ini.dia !== fin.dia) throw new Error('Google Calendar: inicio y fin tienen que ser los dos con hora o los dos solo día.')
  if (fin.ms <= ini.ms) throw new Error('Google Calendar: el fin tiene que ser después del inicio.')
  const j = await pedir<RawEvento>(env, 'POST', '/events?sendUpdates=none', {
    summary: titulo,
    start: ini.campo,
    end: fin.campo,
    ...(e.descripcion ? { description: e.descripcion } : {}),
    ...(e.lugar ? { location: e.lugar } : {}),
  })
  if (!j.id) throw new Error('Google Calendar respondió sin el evento creado.')
  return aEvento(j)
}

/** Las citas entre dos fechas (por defecto: desde ahora), en orden de inicio. Las que se repiten salen una por una. */
export async function listarEventos(o: { desde?: string | Date; hasta?: string | Date; max?: number; buscar?: string } = {}, env: Env = process.env): Promise<Evento[]> {
  const aRfc = (x: string | Date, cual: string) => {
    const ms = x instanceof Date ? x.getTime() : CON_ZONA.test(String(x).trim()) ? Date.parse(String(x).trim()) : Number.NaN
    if (Number.isNaN(ms)) throw new Error(`Google Calendar: «${cual}» tiene que ser un Date o una fecha con zona («2026-12-22T00:00:00-03:00»).`)
    return { txt: new Date(ms).toISOString(), ms }
  }
  const desde = aRfc(o.desde ?? new Date(), 'desde')
  const hasta = o.hasta === undefined ? null : aRfc(o.hasta, 'hasta')
  if (hasta && hasta.ms <= desde.ms) throw new Error('Google Calendar: «hasta» tiene que ser después de «desde».')
  const max = o.max ?? 50
  if (!Number.isInteger(max) || max < 1 || max > 2500) throw new Error('Google Calendar: «max» es un número entero entre 1 y 2.500.')
  if (o.buscar && o.buscar.length > 200) throw new Error('Google Calendar: la búsqueda es muy larga.')
  const q = new URLSearchParams({ timeMin: desde.txt, singleEvents: 'true', orderBy: 'startTime', maxResults: String(max), ...(hasta ? { timeMax: hasta.txt } : {}), ...(o.buscar?.trim() ? { q: o.buscar.trim() } : {}) })
  const j = await pedir<{ items?: RawEvento[] }>(env, 'GET', `/events?${q}`)
  return (j.items ?? []).filter((x) => x.status !== 'cancelled').map(aEvento)
}

interface RawEvento { id?: string; status?: string; htmlLink?: string; summary?: string; description?: string; location?: string; start?: { date?: string; dateTime?: string }; end?: { date?: string; dateTime?: string } }
const aEvento = (x: RawEvento): Evento => ({
  id: x.id ?? '',
  titulo: x.summary ?? '',
  inicio: x.start?.dateTime ?? x.start?.date ?? '',
  fin: x.end?.dateTime ?? x.end?.date ?? '',
  todoElDia: !x.start?.dateTime && !!x.start?.date,
  descripcion: x.description ?? '',
  lugar: x.location ?? '',
  enlace: x.htmlLink ?? '',
  estado: x.status ?? 'confirmed',
})
