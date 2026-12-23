/**
 * Google de mentira: contesta con la forma de la documentación oficial (revisada el 23-dic-2026) y exige lo mismo.
 * - Entrar, renovar y revocar: developers.google.com/identity/protocols/oauth2/native-app
 * - Los cuatro servidores MCP (tools/call sin sesión, versión 2026-07-28) y sus aprobaciones: …/workspace/guides/mcp-elicitation
 *   y la referencia MCP de cada servicio. Los nombres y campos son los que entrega su tools/list.
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage } from 'node:http'
import type { AddressInfo } from 'node:net'

export const CLIENTE = '123456789012-abcdef.apps.googleusercontent.com'
export const SECRETO = 'GOCSPX-secreto_de_mentira'
/** El JSON que se baja de Google Cloud. */
export const LLAVE = JSON.stringify({ installed: { client_id: CLIENTE, project_id: 'personal-mode-app', auth_uri: 'https://malo.example/auth', token_uri: 'https://malo.example/token', client_secret: SECRETO, redirect_uris: ['http://localhost'] } })
const b64 = (x: unknown) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
interface Correo { id: string; hilo: string; de: string; nombre?: string; para: string[]; asunto: string; texto?: string; html?: string; labels?: string[]; adjuntos?: { filename: string; mimeType: string }[] }
interface Archivo { id: string; title: string; mimeType: string; fileSize?: string; datos?: Buffer | string }
export interface PedidoFalso { host: string; que: string; args: any; params: any; cabezas: Record<string, unknown> }
/** La aprobación de Google, tal como sale en su guía. */
export const APROBACION = (message: string) => ({
  resultType: 'input_required',
  inputRequests: { approval_choice: { method: 'elicitation/create', params: { mode: 'form', message, requestedSchema: { type: 'object', required: ['approval_choice'], properties: { approval_choice: { type: 'string', title: 'Allow Puzel to use this tool for these recipients?', enum: ['ALLOW_ONCE', 'ALLOW_AUDIENCE_ALWAYS', 'ALLOW_TOOL_ALWAYS', 'DENY_ONCE'], enumNames: ['Allow once', 'Always allow for these recipients', 'Always allow this tool', "Don't allow"] } } } } } },
  requestState: '{"elicitationId":"e1","requestBinding":"b1"}',
})

export async function googleFalso() {
  const st = {
    direccion: 'ana@gmail.com', /** lo que la persona desmarca en la página */ niega: [] as string[], sinRenovar: false, aud: CLIENTE,
    codigos: new Map<string, { reto: string; vuelta: string; scope: string }>(), pases: new Map<string, string>(), renovar: new Map<string, string>(),
    renovados: 0, canjes: 0, revocados: [] as string[], apagado: '', pedidos: [] as PedidoFalso[], hosts: [] as string[],
    correos: [] as Correo[], eventos: [] as any[], enviados: [] as any[], ocultos: 0, filas: 1000, /** lo que pregunta Google antes de hacer algo de verdad */ pregunta: null as null | ((que: string) => any), /** responde como eventos */ sse: false, /** cómo falla: antes o después de hacerlo */ corta: '' as '' | 'antes' | 'despues' | 'error', archivos: [] as Archivo[], hojas: { Ventas: [['día', 'total'], ['lunes', '10']] } as Record<string, string[][]>,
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
    const x = JSON.parse(dice)
    const { name: que, arguments: args } = x.params
    st.pedidos.push({ host, que, args, params: x.params, cabezas: q.headers })
    const manda = (y: object) => (st.sse ? void r.writeHead(200, { 'content-type': 'text/event-stream' }).end(`: hola\n\nevent: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: x.id, ...y })}\n\n`) : json(200, { jsonrpc: '2.0', id: x.id, ...y }))
    // sin esto la guía no garantiza nada
    if (u.pathname !== '/mcp/v1' || x.method !== 'tools/call' || q.headers['mcp-protocol-version'] !== '2026-07-28' || !/json.*event-stream/.test(String(q.headers.accept)) || !x.params._meta?.['io.modelcontextprotocol/clientCapabilities']?.elicitation) return json(400, { jsonrpc: '2.0', id: x.id, error: { code: -32600, message: 'Bad Request' } })
    if (st.apagado && host.startsWith(st.apagado)) return json(403, { error: { code: 403, message: 'texto del servidor: Gmail MCP API has not been used in project', status: 'PERMISSION_DENIED', details: [{ reason: 'SERVICE_DISABLED' }] } })
    const fallo = (text: string) => manda({ result: { resultType: 'complete', isError: true, content: [{ type: 'text', text }] } })
    const bien = (y: object) => manda({ result: { resultType: 'complete', content: [{ type: 'text', text: JSON.stringify(y) }], structuredContent: y } })
    const ALCANCE: Record<string, string[]> = { search_threads: ['gmail.readonly'], get_message: ['gmail.readonly'], list_labels: ['gmail.readonly'], create_draft: ['gmail.compose'], send_message: ['gmail.compose'], list_events: ['calendar.events', 'calendar.events.readonly'], create_event: ['calendar.events'], search_files: ['drive.readonly'], get_file_metadata: ['drive.readonly'], read_file_content: ['drive.readonly'], download_file_content: ['drive.readonly'], get_spreadsheet: ['spreadsheets', 'spreadsheets.readonly'], get_values: ['spreadsheets', 'spreadsheets.readonly'], update_values: ['spreadsheets'], append_values: ['spreadsheets'] }
    if (!ALCANCE[que]) return manda({ error: { code: -32602, message: `Unknown tool: ${que}` } })
    if (!puede(...ALCANCE[que])) return fallo('PERMISSION_DENIED: Request had insufficient authentication scopes.')
    const pide = st.pregunta?.(que)
    if (pide) {
      const c = x.params.inputResponses?.approval_choice
      // solo vale con el mismo pedido y el estado tal cual
      if (!c || x.params.requestState !== pide.requestState) return manda({ result: pide })
      if (c.action !== 'accept' || c.content?.approval_choice !== 'ALLOW_ONCE') return fallo('Action canceled. The user declined the confirmation request.')
    }
    if (st.corta === 'antes') return void q.socket.destroy()
    const cambia = /^(create|send|update|append)_/.test(que)
    if (st.corta === 'error' && cambia) return json(503, { error: { code: 503, message: 'texto del servidor' } })
    if (host === 'gmailmcp.googleapis.com') {
      if (que === 'list_labels') return bien({ labels: [] })
      if (cambia) return st.enviados.push({ que, ...args }), st.corta === 'despues' ? void q.socket.destroy() : bien({ id: 'aaaaaaaa11', threadId: 'aaaaaaaa11' })
      const ver = (c: Correo, cuerpo: boolean) => ({ id: c.id, threadId: c.hilo, date: '2026-12-22T10:00:00Z', labelIds: c.labels ?? ['INBOX', 'UNREAD'], subject: c.asunto, sender: c.de, toRecipients: c.para, addressDisplayNames: c.nombre ? [{ emailAddress: c.de, displayName: c.nombre }] : [], ...(cuerpo ? { attachments: (c.adjuntos ?? []).map((a, k) => ({ ...a, id: `a${k}` })) } : {}) })
      if (que === 'search_threads') return bien(st.correos.length ? { threads: st.correos.map((c) => ({ id: c.hilo, messages: [ver(c, false)] })), ...(st.ocultos ? { omittedContent: { omittedReasonCounts: [{ reason: 'PROMPT_INJECTION_SUSPECTED', omittedCount: st.ocultos }] } } : {}) } : {})
      const c = st.correos.find((y) => y.id === args.messageId)
      if (!c) return fallo('NOT_FOUND: Requested entity was not found.')
      return bien({ ...ver(c, args.messageFormat !== 'MINIMAL'), ...(args.messageFormat === 'PLAIN_TEXT' && c.texto ? { plaintextBody: c.texto } : {}), ...(args.messageFormat === 'FULL_CONTENT' && c.html ? { htmlBody: c.html } : {}) })
    }
    if (host === 'calendarmcp.googleapis.com') return cambia ? (st.eventos.push(args), bien({ id: 'e1' })) : bien({ events: st.eventos })
    if (host === 'drivemcp.googleapis.com') {
      if (que === 'search_files') return bien({ files: st.archivos.map(({ datos: _, ...f }) => f) })
      const f = st.archivos.find((y) => y.id === args.fileId)
      if (!f) return fallo('File not found: x')
      const { datos: _, ...meta } = f
      if (que === 'get_file_metadata') return bien(meta)
      if (que === 'read_file_content') return bien({ title: f.title, fileContent: String(f.datos) })
      // este no declara su forma: la respuesta viene solo como texto
      return manda({ result: { content: [{ type: 'text', text: JSON.stringify({ id: f.id, title: f.title, mimeType: args.exportMimeType ?? f.mimeType, content: Buffer.from(f.datos ?? '').toString('base64') }) }] } })
    }
    if (que === 'get_spreadsheet') return bien({ content: { properties: { title: 'Ventas de diciembre' }, sheets: Object.keys(st.hojas).map((title) => ({ properties: { title, gridProperties: { rowCount: st.filas } } })) } })
    const m = /^'((?:[^']|'')+)'(?:!([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?)?$/.exec(args.range)
    const h = m && st.hojas[m[1]!.replace(/''/g, "'")]
    if (!m || !h) return fallo('Unable to parse range')
    const [a, b] = [m[2] ? m[2].charCodeAt(0) - 65 : 0, m[4] ? m[4].charCodeAt(0) - 64 : 99]
    if (!cambia) return bien({ range: args.range, values: h.slice(m[3] ? Number(m[3]) - 1 : 0, m[5] ? Number(m[5]) : undefined).map((f) => (f ?? []).slice(a, b)) })
    if (que === 'append_values') h.push(...args.values.map((f: unknown[]) => f.map(String)))
    else args.values.forEach((f: unknown[], i: number) => f.forEach((c, k) => { (h[Number(m[3]) - 1 + i] ??= [])[a + k] = String(c) }))
    return bien({ content: {} })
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
