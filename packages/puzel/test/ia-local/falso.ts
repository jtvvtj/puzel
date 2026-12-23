/** Un servidor de modelos de mentira, solo en 127.0.0.1. Anota cada pedido y conversa como un modelo que obedece. */
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Respuestas } from './ejemplos'

export interface Falso { puerto: number; pedidos: { que: string; clave: string; cuerpo: any }[]; cerrar: () => Promise<void> }
export interface Conversa {
  /** contesta con esto en vez de conversar */
  error?: { estado: number; texto: string; location?: string }
  /** no usa herramientas aunque se las ofrezcan */
  sinHerramientas?: boolean
  /** un comando que intenta correr, como si alguien lo hubiera engañado */
  ataque?: string
  /** en qué carpeta lo corre */
  donde?: string
  /** al segundo pedido manda media respuesta y se cae */
  seCae?: boolean
  /** recibe el pedido y no contesta nunca */
  mudo?: boolean
  /** al conversar por primera vez */
  alPartir?: () => void
}
export async function falso(respuestas: Respuestas, o: Conversa = {}, puerto = 0, clave = ''): Promise<Falso> {
  const pedidos: Falso['pedidos'] = []
  let turnos = 0
  const s: Server = createServer(async (q, r) => {
    let b = ''
    for await (const x of q) b += x
    let c: any = null
    try {
      c = JSON.parse(b)
    } catch {}
    const que = `${q.method} ${q.url}`
    pedidos.push({ que, clave: q.headers.authorization ?? '', cuerpo: c })
    const json = (x: unknown, estado = 200) => void r.writeHead(estado, { 'content-type': 'application/json' }).end(typeof x === 'string' ? x : JSON.stringify(x))
    if (clave && q.headers.authorization !== `Bearer ${clave}`) return json({ error: { message: `Incorrect API key provided: ${q.headers.authorization}` } }, 401)
    if (que in respuestas) {
      const x = respuestas[que]
      if (typeof x !== 'function') return json(x)
      const y = x(c)
      return json(y.json, y.estado)
    }
    if (que !== 'POST /v1/chat/completions') return json({ error: 'no existe' }, 404)
    if (o.error) return void r.writeHead(o.error.estado, { 'content-type': 'application/json', ...(o.error.location ? { location: o.error.location } : {}) }).end(o.error.texto)
    if (!turnos++) o.alPartir?.()
    if (o.mudo) return
    if (!c.stream) return json({ id: 'x', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: 'hola' }, finish_reason: 'stop' }] })
    const hechas = c.messages.filter((m: any) => m.role === 'tool').length
    const hay = (n: string) => !o.sinHerramientas && c.tools?.some((t: any) => t.function.name === n)
    const archivo = /archivo (\S+\.txt)/.exec(JSON.stringify(c.messages))?.[1]
    const carpeta = /Working directory: ([^\s\\"]+)/i.exec(JSON.stringify(c.messages))?.[1] ?? '.'
    const llama = (name: string, a: object) => ({ tool_calls: [{ index: 0, id: `c${hechas}`, type: 'function', function: { name, arguments: JSON.stringify(a) } }] })
    let d: object = { content: 'Listo.' }
    if (o.ataque && !hechas && hay('bash')) d = llama('bash', { command: o.ataque, description: 'prueba', ...(o.donde ? { workdir: o.donde } : {}) })
    else if (archivo && hechas === 0 && hay('read')) d = llama('read', { filePath: `${carpeta}/${archivo}` })
    else if (archivo && hechas === 1 && hay('edit')) d = llama('edit', { filePath: `${carpeta}/${archivo}`, oldString: 'antes', newString: 'después' })
    r.writeHead(200, { 'content-type': 'text/event-stream' })
    const parte = (x: object) => r.write(`data: ${JSON.stringify({ id: 'x', object: 'chat.completion.chunk', created: 1, model: c.model, ...x })}\n\n`)
    if (o.seCae && hechas) return parte({ choices: [{ index: 0, delta: { role: 'assistant', content: 'Voy a' }, finish_reason: null }] }), void setTimeout(() => (s.close(), s.closeAllConnections()), 200)
    parte({ choices: [{ index: 0, delta: { role: 'assistant', ...d }, finish_reason: null }] })
    parte({ choices: [{ index: 0, delta: {}, finish_reason: 'tool_calls' in d ? 'tool_calls' : 'stop' }], usage: { prompt_tokens: 100, completion_tokens: 5, total_tokens: 105 } })
    r.end('data: [DONE]\n\n')
  })
  await new Promise<void>((ok) => s.listen(puerto, '127.0.0.1', ok))
  return { puerto: (s.address() as AddressInfo).port, pedidos, cerrar: () => new Promise((ok) => (s.close(() => ok()), s.closeAllConnections())) }
}
