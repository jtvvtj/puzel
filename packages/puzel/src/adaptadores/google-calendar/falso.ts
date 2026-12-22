/**
 * Google Calendar de mentira sobre el arnés: el mismo servidor de permisos de Google Sheets (revisa la firma RS256 del
 * JWT) y la API v3 de eventos (crear y listar en memoria). Respuestas y errores con la forma de la documentación oficial
 * ({ error: { errors: [{ domain, reason, message }], code, message } }).
 */
import { randomBytes } from 'node:crypto'
import type { Servicios } from '../../comprobar/arnes'
import { CORREO_FALSO, type Llaves, llavesDePrueba, montarTokenFalso } from '../google-sheets/falso'

export const CALENDARIO_FALSO = 'peluqueria.ana@gmail.com'

interface Ev { id: string; status: string; htmlLink: string; summary?: string; description?: string; location?: string; start: { date?: string; dateTime?: string; timeZone?: string }; end: { date?: string; dateTime?: string; timeZone?: string } }
const err = (code: number, reason: string, message: string, domain = 'global') => ({ error: { errors: [{ domain, reason, message }], code, message } })

export function montarFalso(s: Servicios, llaves: Llaves = llavesDePrueba()) {
  const { autorizado } = montarTokenFalso(s, llaves.publica, 'https://www.googleapis.com/auth/calendar.events')
  const eventos: Ev[] = []
  const estado = { limite: false, soloLectura: false }
  const prefijo = `/calendar/v3/calendars/${encodeURIComponent(CALENDARIO_FALSO)}/events`
  const revisar = (ruta: string) => {
    if (!autorizado()) return err(401, 'authError', 'Invalid Credentials')
    if (estado.limite) return err(403, 'rateLimitExceeded', 'Rate Limit Exceeded', 'usageLimits')
    if (!ruta.startsWith(prefijo)) return err(404, 'notFound', 'Not Found')
    return null
  }
  const ms = (t: { date?: string; dateTime?: string }) => Date.parse(t.dateTime ?? `${t.date}T00:00:00Z`)

  s.extra['POST /calendar'] = (c: Partial<Ev>, ruta: string) => {
    const e = revisar(ruta)
    if (e) return e
    if (estado.soloLectura) return err(403, 'requiredAccessLevel', 'You need to have writer access to this calendar.')
    if (!c.start || !c.end) return err(400, 'required', 'Missing end time.')
    if (c.start.dateTime && !/(Z|[+-]\d{2}:\d{2})$/.test(c.start.dateTime) && !c.start.timeZone) return err(400, 'timeRangeEmpty', 'Missing time zone definition for start time.')
    if (ms(c.end) <= ms(c.start)) return err(400, 'timeRangeEmpty', 'The specified time range is empty.')
    const id = randomBytes(10).toString('hex')
    const ev: Ev = { id, status: 'confirmed', htmlLink: `https://www.google.com/calendar/event?eid=${id}`, summary: c.summary, description: c.description, location: c.location, start: c.start, end: c.end }
    eventos.push(ev)
    return { kind: 'calendar#event', etag: `"${id}"`, ...ev }
  }
  s.extra['GET /calendar'] = (_c: unknown, ruta: string) => {
    const e = revisar(ruta)
    if (e) return e
    const q = new URLSearchParams(ruta.split('?')[1] ?? '')
    if (q.get('orderBy') === 'startTime' && q.get('singleEvents') !== 'true') return err(400, 'invalid', 'The requested ordering is not available for the particular query.')
    const min = q.get('timeMin') ? Date.parse(q.get('timeMin')!) : -Infinity
    const max = q.get('timeMax') ? Date.parse(q.get('timeMax')!) : Infinity
    const texto = (q.get('q') ?? '').toLowerCase()
    const items = eventos
      .filter((x) => ms(x.end) > min && ms(x.start) < max)
      .filter((x) => !texto || `${x.summary} ${x.description} ${x.location}`.toLowerCase().includes(texto))
      .sort((a, b) => ms(a.start) - ms(b.start))
      .slice(0, Number(q.get('maxResults') ?? 250))
    return { kind: 'calendar#events', summary: CALENDARIO_FALSO, timeZone: 'America/Santiago', items }
  }
  return {
    eventos,
    estado,
    env: {
      GOOGLE_CUENTA_SERVICIO_CORREO: CORREO_FALSO,
      GOOGLE_CUENTA_SERVICIO_LLAVE: llaves.privada.replace(/\n/g, '\\n'),
      GOOGLE_CALENDARIO_ID: CALENDARIO_FALSO,
      GOOGLE_API_URL: s.url,
    },
  }
}
