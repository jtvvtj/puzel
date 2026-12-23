/**
 * Un Telegram de mentira en 127.0.0.1, con las respuestas de https://core.telegram.org/bots/api (Bot API 10.5, leída el
 * 2026-12-23): getUpdates con offset y espera larga, errores con error_code y parameters.retry_after, y los objetos
 * Update, Message y CallbackQuery con sus campos.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

export const CLAVE = '110201543:AAHdqTcvCH1vGWJxfSeofSAs0K5PALDsaw'
type Persona = { id: number; is_bot: boolean; first_name: string; last_name?: string; username?: string; language_code?: string }
export const ANA: Persona = { id: 5001, is_bot: false, first_name: 'Ana', last_name: 'Rojas', username: 'ana_r', language_code: 'es' }
export const INTRUSO: Persona = { id: 6666, is_bot: false, first_name: 'Otro' }
export interface Enviado { message_id: number; chat_id: number; text: string; entities?: { type: string; offset: number; length: number }[]; reply_markup?: { inline_keyboard: { text: string; callback_data: string }[][] }; parse_mode?: string }

export async function telegramFalso() {
  const st = {
    clave: CLAVE,
    /** getUpdates: lo que hay en la cola */
    cola: [] as any[],
    sigue: 900,
    offsets: [] as (number | undefined)[],
    permitidos: [] as unknown[],
    enviados: [] as Enviado[],
    editados: [] as Enviado[],
    archivos: [] as { nombre: string; texto: string; chat: string }[],
    contestados: [] as { callback_query_id: string; text?: string }[],
    ordenes: [] as any[],
    pedidos: [] as string[],
    web: '',
    /** falla que se devuelve: método → lista de respuestas */
    fallas: new Map<string, ({ s: number; j: object } | 'corta')[]>(),
    adelanto: 0,
  }
  let n = 100
  let avisar = () => {}
  const json = (res: ServerResponse, s: number, x: object) => void res.writeHead(s, { 'content-type': 'application/json', date: new Date(Date.now() + st.adelanto).toUTCString() }).end(JSON.stringify(x))
  const cuerpo = async (q: IncomingMessage) => {
    const p: Buffer[] = []
    for await (const c of q) p.push(c as Buffer)
    const b = Buffer.concat(p)
    if (!/multipart/.test(q.headers['content-type'] ?? '')) return JSON.parse(b.toString() || '{}')
    return new Response(b, { headers: { 'content-type': q.headers['content-type']! } }).formData()
  }
  const server: Server = createServer((q, res) => void (async () => {
    const m = /^\/bot([^/]+)\/(\w+)$/.exec(q.url ?? '')
    const x = await cuerpo(q)
    if (!m) return json(res, 404, { ok: false, error_code: 404, description: 'Not Found' })
    const [, clave, metodo] = m as unknown as [string, string, string]
    st.pedidos.push(metodo)
    const f = st.fallas.get(metodo)?.shift()
    if (f === 'corta') return void q.socket.destroy()
    if (f) return json(res, f.s, f.j)
    if (clave !== st.clave) return json(res, 401, { ok: false, error_code: 401, description: 'Unauthorized' })
    const bien = (result: unknown) => json(res, 200, { ok: true, result })
    if (metodo === 'getMe') return bien({ id: 110201543, is_bot: true, first_name: 'Puzel de Ana', username: 'ana_puzel_bot', can_join_groups: true })
    if (metodo === 'getWebhookInfo') return bien({ url: st.web, has_custom_certificate: false, pending_update_count: 0 })
    if (metodo === 'setMyCommands') return (st.ordenes.push(x), bien(true))
    if (metodo === 'getUpdates') {
      st.offsets.push(x.offset)
      st.permitidos.push(x.allowed_updates)
      if (x.offset !== undefined) st.cola = st.cola.filter((u) => u.update_id >= x.offset)
      if (!st.cola.length) await new Promise<void>((ok) => ((avisar = ok), setTimeout(ok, (x.timeout ?? 0) * 1000), res.on('close', ok)))
      return bien(st.cola.slice(0, x.limit ?? 100))
    }
    if (metodo === 'sendMessage') {
      if (!x.text?.trim() || x.text.length > 4096) return json(res, 400, { ok: false, error_code: 400, description: 'Bad Request: message is too long' })
      for (const b of x.reply_markup?.inline_keyboard.flat() ?? []) if (Buffer.byteLength(b.callback_data) > 64) return json(res, 400, { ok: false, error_code: 400, description: 'Bad Request: BUTTON_DATA_INVALID' })
      const e = { ...x, message_id: ++n }
      st.enviados.push(e)
      return bien({ message_id: e.message_id, date: Math.floor(Date.now() / 1000), chat: { id: x.chat_id, type: 'private' }, text: x.text })
    }
    if (metodo === 'editMessageText') return (st.editados.push(x), bien({ message_id: x.message_id }))
    if (metodo === 'answerCallbackQuery') return (st.contestados.push(x), bien(true))
    if (metodo === 'sendDocument') {
      const d = x.get('document') as File
      st.archivos.push({ nombre: d.name, texto: await d.text(), chat: String(x.get('chat_id')) })
      return bien({ message_id: ++n })
    }
    json(res, 404, { ok: false, error_code: 404, description: 'Not Found' })
  })().catch(() => res.destroy()))
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok))
  const poner = (...us: object[]) => {
    for (const u of us) st.cola.push({ update_id: ++st.sigue, ...u })
    avisar()
  }
  const mensaje = (text: string, x: object = {}, de: Persona = ANA) => ({ message: { message_id: ++n, from: de, chat: { id: de.id, type: 'private' }, date: Math.floor((Date.now() + st.adelanto) / 1000), text, ...x } })
  return {
    st,
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    poner,
    mensaje,
    escribe: (text: string, x: object = {}, de: Persona = ANA) => poner(mensaje(text, x, de)),
    /** Aprieta el botón que dice `texto`, en el último mensaje que lo tenga (o en `de`). */
    boton(texto: string, x: { de?: Persona; en?: Enviado; mensaje?: number } = {}) {
      const e = x.en ?? st.enviados.findLast((m) => m.reply_markup?.inline_keyboard.flat().some((b) => b.text.includes(texto)))!
      const data = e.reply_markup!.inline_keyboard.flat().find((b) => b.text.includes(texto))!.callback_data
      const de = x.de ?? ANA
      poner({ callback_query: { id: `q${++n}`, from: de, chat_instance: '1', data, message: { message_id: x.mensaje ?? e.message_id, date: 1, chat: { id: de.id, type: 'private' } } } })
    },
    cerrar: () => (server.closeAllConnections(), server.close()),
  }
}
