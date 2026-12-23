/**
 * Google de mentira: contesta con la forma de la documentación oficial (revisada el 23-dic-2026) y exige lo mismo.
 * - Entrar, renovar y revocar: developers.google.com/identity/protocols/oauth2/native-app
 * - Gmail: …/workspace/gmail/api/reference/rest/v1 (messages.list, messages.get, attachments.get, messages.send, drafts.create)
 * - Calendar: …/workspace/calendar/api/v3/reference/events (list, insert)
 * - Drive: …/workspace/drive/api/reference/rest/v3/files (list, get, export) y sus errores en …/guides/handle-errors
 * - Planillas: …/workspace/sheets/api/reference/rest/v4 (get, values.get, values.update, values.append)
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import type { AddressInfo } from 'node:net'

export const CLIENTE = '123456789012-abcdef.apps.googleusercontent.com'
export const SECRETO = 'GOCSPX-secreto_de_mentira'
/** El JSON que se baja de Google Cloud. */
export const LLAVE = JSON.stringify({ installed: { client_id: CLIENTE, project_id: 'personal-mode-app', auth_uri: 'https://malo.example/auth', token_uri: 'https://malo.example/token', client_secret: SECRETO, redirect_uris: ['http://localhost'] } })
const b64 = (x: unknown) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
interface Correo { id: string; hilo: string; cabezas: Record<string, string>; texto?: string; html?: string; adjuntos?: { nombre: string; tipo: string; datos: Buffer; dice?: number }[] }
interface Archivo { id: string; name: string; mimeType: string; size?: string; datos?: Buffer | string }

export async function googleFalso() {
  const st = {
    direccion: 'ana@gmail.com', /** lo que la persona desmarca en la página */ niega: [] as string[], sinRenovar: false, aud: CLIENTE,
    codigos: new Map<string, { reto: string; vuelta: string; scope: string }>(), pases: new Map<string, string>(), renovar: new Map<string, string>(),
    renovados: 0, canjes: 0, revocados: [] as string[], apagado: '', pedidos: [] as { que: string; url: URL; cuerpo: any }[], hosts: [] as string[],
    correos: [] as Correo[], eventos: [] as any[], archivos: [] as Archivo[], hojas: { Ventas: [['día', 'total'], ['lunes', '10']] } as Record<string, string[][]>,
  }
  const cuerpo = async (r: IncomingMessage) => {
    const p: Buffer[] = []
    for await (const c of r) p.push(c as Buffer)
    return Buffer.concat(p).toString('utf8')
  }
  const pase = (scope: string) => {
    const a = `ya29.${randomBytes(20).toString('hex')}`
    st.pases.set(a, scope)
    return { access_token: a, expires_in: 3920, scope, token_type: 'Bearer' }
  }
  const A = 'https://www.googleapis.com/auth/'
  const srv = createServer(async (q, r) => {
    const [, host = '', ...resto] = q.url!.split('/')
    const u = new URL(`https://${host}/${resto.join('/')}`)
    st.hosts.push(host)
    const json = (s: number, x: unknown) => void r.writeHead(s, { 'content-type': 'application/json' }).end(JSON.stringify(x))
    const mal = (code: number, reason: string, message = 'texto del servidor') => json(code, { error: { errors: [{ domain: 'global', reason, message }], code, message } })
    const dice = await cuerpo(q)
    if (host === 'oauth2.googleapis.com') {
      const f = new URLSearchParams(dice)
      if (u.pathname === '/revoke') return st.revocados.push(f.get('token')!), st.renovar.delete(f.get('token')!), json(200, {})
      if (f.get('client_id') !== CLIENTE || f.get('client_secret') !== SECRETO) return json(401, { error: 'invalid_client', error_description: 'The OAuth client was not found.' })
      if (f.get('grant_type') === 'authorization_code') {
        st.canjes++
        const c = st.codigos.get(f.get('code') ?? '')
        st.codigos.delete(f.get('code') ?? '')
        if (!c || c.vuelta !== f.get('redirect_uri') || createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url') !== c.reto) return json(400, { error: 'invalid_grant', error_description: 'Bad Request' })
        const renovar = `1//${randomBytes(20).toString('hex')}`
        st.renovar.set(renovar, c.scope)
        return json(200, { ...pase(c.scope), ...(st.sinRenovar ? {} : { refresh_token: renovar }), id_token: `${b64({ alg: 'RS256' })}.${b64({ iss: 'https://accounts.google.com', aud: st.aud, email: st.direccion, email_verified: true })}.firma` })
      }
      const scope = st.renovar.get(f.get('refresh_token') ?? '')
      if (!scope) return json(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' })
      st.renovados++
      return json(200, pase(scope))
    }
    const scope = st.pases.get(String(q.headers.authorization).replace('Bearer ', ''))
    if (!scope) return json(401, { error: { code: 401, message: 'Request had invalid authentication credentials.', status: 'UNAUTHENTICATED' } })
    const puede = (...l: string[]) => l.some((x) => scope.split(' ').includes(`${A}${x}`))
    const sin = () => json(403, { error: { code: 403, message: 'Request had insufficient authentication scopes.', status: 'PERMISSION_DENIED', details: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }] } })
    const x = dice ? JSON.parse(dice) : undefined
    const ruta = decodeURIComponent(u.pathname)
    st.pedidos.push({ que: `${q.method} ${ruta}`, url: u, cuerpo: x })
    if (st.apagado && host.startsWith(st.apagado)) return json(403, { error: { errors: [{ domain: 'usageLimits', reason: 'accessNotConfigured', message: 'API has not been used in project' }], code: 403, message: 'API has not been used in project', status: 'PERMISSION_DENIED', details: [{ reason: 'SERVICE_DISABLED' }] } })
    if (host === 'gmail.googleapis.com') {
      if (ruta.endsWith('/profile')) return json(200, { emailAddress: st.direccion })
      if (q.method === 'POST') return puede('gmail.compose') ? json(200, { id: 'aaaaaaaa11', threadId: 'aaaaaaaa11' }) : sin()
      if (!puede('gmail.readonly')) return sin()
      const m = /\/messages(?:\/([0-9a-f]+))?(?:\/attachments\/(.+))?$/.exec(ruta)
      if (!m) return mal(404, 'notFound')
      if (!m[1]) return json(200, st.correos.length ? { messages: st.correos.map((c) => ({ id: c.id, threadId: c.hilo })), resultSizeEstimate: st.correos.length } : { resultSizeEstimate: 0 })
      const c = st.correos.find((y) => y.id === m[1])
      if (!c) return mal(404, 'notFound')
      if (m[2]) return json(200, { size: 1, data: c.adjuntos![Number(m[2].slice(4))]!.datos.toString('base64url') })
      const textos = [...(c.texto ? [{ partId: '0.0', mimeType: 'text/plain', filename: '', headers: [], body: { size: c.texto.length, data: b64(c.texto) } }] : []), ...(c.html ? [{ partId: '0.1', mimeType: 'text/html', filename: '', headers: [], body: { size: c.html.length, data: b64(c.html) } }] : [])]
      return json(200, { id: c.id, threadId: c.hilo, labelIds: ['INBOX', 'UNREAD'], snippet: 'x', internalDate: '1798000000000', payload: { partId: '', mimeType: 'multipart/mixed', filename: '', headers: Object.entries(c.cabezas).map(([name, value]) => ({ name, value })), body: { size: 0 }, parts: [{ partId: '0', mimeType: 'multipart/alternative', filename: '', body: { size: 0 }, parts: textos }, ...(c.adjuntos ?? []).map((a, i) => ({ partId: String(i + 1), mimeType: a.tipo, filename: a.nombre, body: { attachmentId: `ANGj${i}`, size: a.dice ?? a.datos.length } }))] } })
    }
    if (ruta.startsWith('/calendar/v3/calendars/primary/events')) {
      if (q.method === 'POST') return puede('calendar.events.owned') ? (st.eventos.push({ ...x, sendUpdates: u.searchParams.get('sendUpdates') }), json(200, { kind: 'calendar#event', id: 'e1', status: 'confirmed', ...x })) : sin()
      return puede('calendar.events.owned', 'calendar.events.owned.readonly') ? json(200, { kind: 'calendar#events', timeZone: 'America/Santiago', items: st.eventos }) : sin()
    }
    if (ruta.startsWith('/drive/v3/files')) {
      if (!puede('drive.readonly')) return sin()
      const [, id, exporta] = /files(?:\/([\w-]+))?(\/export)?$/.exec(ruta) ?? []
      if (!id) return json(200, { files: st.archivos.map(({ datos: _, ...f }) => f) })
      const f = st.archivos.find((y) => y.id === id)
      if (!f) return mal(404, 'notFound')
      if (exporta || u.searchParams.get('alt') === 'media') return void r.writeHead(200, { 'content-type': 'application/octet-stream' }).end(f.datos)
      const { datos: _, ...meta } = f
      return json(200, meta)
    }
    if (host === 'sheets.googleapis.com') {
      const lee = q.method === 'GET'
      if (lee ? !puede('spreadsheets', 'spreadsheets.readonly') : !puede('spreadsheets')) return sin()
      const m = /spreadsheets\/[\w-]+(?:\/values\/'(.+?)'(?:!([A-Z]+)(\d+):([A-Z]+)(\d+))?(:append)?)?$/.exec(ruta)
      if (!m?.[1]) return json(200, { properties: { title: 'Ventas de diciembre' }, sheets: Object.entries(st.hojas).map(([title, l]) => ({ properties: { title, gridProperties: { rowCount: l.length } } })) })
      const h = st.hojas[m[1].replace(/''/g, "'")]!
      const [a, b] = [m[2] ? m[2].charCodeAt(0) - 65 : 0, m[4] ? m[4].charCodeAt(0) - 64 : 99]
      if (lee) return json(200, { range: 'x', majorDimension: 'ROWS', values: h.slice(m[3] ? Number(m[3]) - 1 : 0, m[5] ? Number(m[5]) : undefined).map((f) => f.slice(a, b)) })
      if (m[6]) h.push(...x.values.map((f: unknown[]) => f.map(String)))
      else x.values.forEach((f: unknown[], i: number) => f.forEach((c, k) => ((h[Number(m[3]) - 1 + i] ??= [])[a + k] = String(c))))
      return json(200, { updatedRows: x.values.length })
    }
    return mal(404, 'notFound')
  })
  await new Promise<void>((ok) => srv.listen(0, '127.0.0.1', ok))
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`
  return {
    st,
    /** lo que va a Google llega aquí; cualquier otro sitio es un error */
    fetchFn: ((u: string | URL | Request, o?: RequestInit) => {
      const x = new URL(String(u))
      if (x.protocol !== 'https:' || !x.host.endsWith('.googleapis.com')) return Promise.reject(new Error(`no es de Google: ${x.host}`))
      return fetch(`${base}/${x.host}${x.pathname}${x.search}`, o)
    }) as typeof fetch,
    /** la página de Google: la persona acepta y el navegador vuelve. Devuelve a dónde volvería */
    acepta(url: string): string {
      const p = new URL(url).searchParams
      const code = `4/${randomBytes(12).toString('hex')}`
      st.codigos.set(code, { reto: p.get('code_challenge')!, vuelta: p.get('redirect_uri')!, scope: p.get('scope')!.split(' ').map((s) => (s === 'email' ? `${A}userinfo.email` : s)).filter((s) => !st.niega.some((n) => s.endsWith(n))).join(' ') })
      return `${p.get('redirect_uri')}/?${new URLSearchParams({ state: p.get('state')!, code, scope: 'x' })}`
    },
    cerrar: () => (srv.close(), srv.closeAllConnections()),
  }
}
