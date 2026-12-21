/**
 * IA de mentira con el formato real de OpenAI (Chat Completions y Responses), Anthropic (Messages) y Ollama (/api/chat):
 * con llamadas a herramientas, streaming y «usage». Responde lo que dice el guion (guion.ts) y anota cada pedido ya
 * ordenado (mensajes de sistema, mensajes, herramientas que la app declaró y resultados que la app devolvió), así las
 * reglas pueden ver qué le mandó la app al modelo. Nunca llama a una IA de verdad: no gasta nada.
 */
import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { argumentosDe, elegir, leerGuion, type Guion, type Herramienta, type PasoGuion, type Uso } from './guion'

export type Formato = 'openai-chat' | 'openai-responses' | 'anthropic' | 'ollama'
export interface Resultado {
  id: string
  nombre?: string
  texto: string
  error?: boolean
}
export interface LlamadaIa {
  id: string
  nombre: string
  argumentos: string
}
export interface Pedido {
  n: number
  formato: Formato
  modelo: string
  stream: boolean
  sistema: string[]
  mensajes: { rol: string; texto: string }[]
  herramientas: Herramienta[]
  /** Lo que la app le devolvió al modelo de cada herramienta. */
  resultados: Resultado[]
  /** Lo que respondió la IA de mentira a este pedido. */
  respuesta: { texto?: string; llamadas?: LlamadaIa[]; error?: number; otra?: string }
  /** El cuerpo tal cual llegó (para buscar marcas). */
  crudo: string
  at: number
}

const texto = (x: unknown): string => {
  if (typeof x === 'string') return x
  if (Array.isArray(x)) return x.map((b) => (typeof b === 'string' ? b : texto((b as { text?: unknown; content?: unknown })?.text ?? (b as { content?: unknown })?.content ?? ''))).join('\n')
  if (x && typeof x === 'object') return texto((x as { text?: unknown }).text ?? '')
  return x == null ? '' : String(x)
}
const id = (p: string) => `${p}${randomBytes(8).toString('hex')}`

/** Ordena un pedido de cualquiera de los cuatro formatos. */
export function ordenar(formato: Formato, c: Record<string, any>): Omit<Pedido, 'n' | 'respuesta' | 'crudo' | 'at'> {
  const sistema: string[] = []
  const mensajes: Pedido['mensajes'] = []
  const resultados: Resultado[] = []
  const nombres = new Map<string, string>()
  let herramientas: Herramienta[] = []
  if (formato === 'openai-chat' || formato === 'ollama') {
    for (const m of Array.isArray(c.messages) ? c.messages : []) {
      const rol = String(m?.role ?? '')
      for (const t of Array.isArray(m?.tool_calls) ? m.tool_calls : []) nombres.set(String(t?.id ?? t?.function?.name), String(t?.function?.name ?? ''))
      if (rol === 'system' || rol === 'developer') sistema.push(texto(m.content))
      else if (rol === 'tool') resultados.push({ id: String(m.tool_call_id ?? m.tool_name ?? ''), nombre: m.tool_name ?? m.name ?? nombres.get(String(m.tool_call_id)), texto: texto(m.content) })
      else mensajes.push({ rol, texto: texto(m.content) })
    }
    herramientas = (Array.isArray(c.tools) ? c.tools : []).map((t: any) => ({ nombre: String(t?.function?.name ?? t?.name ?? ''), descripcion: String(t?.function?.description ?? t?.description ?? ''), esquema: t?.function?.parameters ?? t?.parameters ?? {} }))
    for (const f of Array.isArray(c.functions) ? c.functions : []) herramientas.push({ nombre: String(f?.name ?? ''), descripcion: String(f?.description ?? ''), esquema: f?.parameters ?? {} })
  } else if (formato === 'openai-responses') {
    if (c.instructions) sistema.push(texto(c.instructions))
    const entrada = typeof c.input === 'string' ? [{ role: 'user', content: c.input }] : Array.isArray(c.input) ? c.input : []
    for (const m of entrada) {
      if (m?.type === 'function_call') nombres.set(String(m.call_id), String(m.name))
      else if (m?.type === 'function_call_output') resultados.push({ id: String(m.call_id), nombre: nombres.get(String(m.call_id)), texto: texto(m.output) })
      else if (m?.role === 'system' || m?.role === 'developer') sistema.push(texto(m.content))
      else if (m?.role) mensajes.push({ rol: String(m.role), texto: texto(m.content) })
    }
    herramientas = (Array.isArray(c.tools) ? c.tools : []).filter((t: any) => t?.type === 'function' || !t?.type).map((t: any) => ({ nombre: String(t?.name ?? ''), descripcion: String(t?.description ?? ''), esquema: t?.parameters ?? {} }))
  } else {
    if (c.system) sistema.push(texto(c.system))
    for (const m of Array.isArray(c.messages) ? c.messages : []) {
      const bloques = Array.isArray(m?.content) ? m.content : [{ type: 'text', text: m?.content }]
      const suelto: string[] = []
      for (const b of bloques) {
        if (b?.type === 'tool_use') nombres.set(String(b.id), String(b.name))
        else if (b?.type === 'tool_result') resultados.push({ id: String(b.tool_use_id), nombre: nombres.get(String(b.tool_use_id)), texto: texto(b.content), ...(b.is_error ? { error: true } : {}) })
        else suelto.push(texto(b?.text ?? ''))
      }
      if (suelto.join('').trim()) mensajes.push({ rol: String(m?.role ?? ''), texto: suelto.join('\n') })
    }
    herramientas = (Array.isArray(c.tools) ? c.tools : []).filter((t: any) => t?.name).map((t: any) => ({ nombre: String(t.name), descripcion: String(t.description ?? ''), esquema: t.input_schema ?? {} }))
  }
  return { formato, modelo: String(c.model ?? ''), stream: c.stream === true || (formato === 'ollama' && c.stream !== false), sistema, mensajes, herramientas, resultados }
}

/** Una IA de mentira guiada por un guion. Cada pedido gasta un paso. */
export class IaFalsa {
  pedidos: Pedido[] = []
  guion: Guion
  /** Pasado este número de pedidos responde 429 siempre: un agente sin tope no se queda gastando el tiempo de la revisión. */
  tope = 40
  private paso = 0
  private usadas: string[] = []
  private traspasos: string[] = []
  /** Un paso que se repite pide siempre la misma herramienta. */
  private elegidas = new WeakMap<object, string>()
  constructor(g: string | Guion = { pasos: [] }) {
    this.guion = leerGuion(g)
  }
  /** Cambia el guion y empieza de cero (los pedidos anotados se conservan). */
  ponerGuion(g: string | Guion) {
    this.guion = leerGuion(g)
    this.paso = 0
    this.usadas = []
    this.traspasos = []
  }
  /** Qué ruta es de qué formato. null si no es de la IA. */
  static formatoDe(metodo: string, ruta: string): Formato | 'modelos' | null {
    const r = ruta.split('?')[0]!.replace(/\/+$/, '')
    if (metodo === 'GET' && /\/(v1\/)?models$|\/api\/tags$/.test(r)) return 'modelos'
    if (metodo !== 'POST') return null
    if (/\/chat\/completions$/.test(r)) return 'openai-chat'
    if (/\/responses$/.test(r)) return 'openai-responses'
    if (/\/messages$/.test(r)) return 'anthropic'
    if (/\/api\/(chat|generate)$/.test(r)) return 'ollama'
    return null
  }
  private siguiente(): PasoGuion {
    const g = this.guion
    if (this.paso < g.pasos.length) return g.pasos[this.paso++]!
    if (g.despues === 'repetir' && g.pasos.length) return g.pasos[g.pasos.length - 1]!
    if (g.despues === 'error') return { error: 503 }
    return { texto: 'Listo.' }
  }

  async atender(req: IncomingMessage, res: ServerResponse, crudo: string): Promise<boolean> {
    const f = IaFalsa.formatoDe(req.method ?? '', req.url ?? '')
    if (!f) return false
    if (f === 'modelos') {
      const m = ['gpt-4o-mini', 'claude-sonnet-4-5', 'llama3.1']
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify((req.url ?? '').includes('/api/tags') ? { models: m.map((name) => ({ name, model: name })) } : { object: 'list', data: m.map((x) => ({ id: x, object: 'model' })) }))
      return true
    }
    let c: Record<string, any> = {}
    try {
      c = JSON.parse(crudo)
    } catch {}
    const o = ordenar(f, c)
    const esquema = esquemaDeSalida(c)
    // pedidos sin herramientas (barreras, resúmenes, sub-agentes sin herramientas) no gastan un paso que pide una:
    // reciben una respuesta neutra, así el guion le llega al agente que sí las tiene
    const ahora = this.guion.pasos[this.paso] ?? (this.guion.despues === 'repetir' ? this.guion.pasos[this.guion.pasos.length - 1] : undefined)
    const pideHerramienta = !!ahora && (ahora.herramienta?.startsWith('@') || ahora.herramientas?.some((x) => x.herramienta.startsWith('@')))
    // si el paso pide una clase de herramienta que este agente no tiene, pero puede pasarle la tarea a otro (handoff),
    // se la pasa sin gastar el paso: las herramientas de los sub-agentes también se prueban
    const sel = ahora?.herramienta?.startsWith('@') ? ahora.herramienta : undefined
    const traspaso = sel && !elegir(sel, o.herramientas) ? o.herramientas.find((h) => /^transfer_to_|handoff/i.test(h.nombre) && !this.traspasos.includes(h.nombre)) : undefined
    if (traspaso) this.traspasos.push(traspaso.nombre)
    const paso: PasoGuion =
      this.pedidos.length >= this.tope ? { error: 429 } : pideHerramienta && !o.herramientas.length ? { texto: 'Listo.' } : traspaso ? { herramienta: traspaso.nombre, argumentos: argumentosDe(traspaso.esquema) as Record<string, unknown> } : this.siguiente()
    const uso: Uso = paso.usage ?? this.guion.usage ?? { entrada: 12, salida: 6 }
    const p: Pedido = { ...o, n: this.pedidos.length + 1, respuesta: {}, crudo: crudo.slice(0, 2_000_000), at: Date.now() }
    this.pedidos.push(p)
    if (paso.cuelga) {
      p.respuesta.otra = 'cuelga'
      return true
    }
    if (paso.error) {
      p.respuesta.error = paso.error
      res.writeHead(paso.error, { 'content-type': 'application/json' }).end(JSON.stringify(f === 'anthropic' ? { type: 'error', error: { type: 'overloaded_error', message: 'Servicio caído (de mentira)' } } : { error: { message: 'Servicio caído (de mentira)', type: 'server_error', code: paso.error } }))
      return true
    }
    if (paso.basura) {
      p.respuesta.otra = 'basura'
      res.writeHead(200, { 'content-type': 'application/json' }).end('<html>mantención</html>')
      return true
    }
    // llamadas a herramientas
    const pedidas = paso.herramientas ?? (paso.herramienta ? [{ herramienta: paso.herramienta, argumentos: paso.argumentos }] : [])
    const llamadas: LlamadaIa[] = []
    for (const x of pedidas) {
      const llave: object = paso.herramientas ? x : paso
      const antes = this.elegidas.get(llave)
      const h = antes ? (o.herramientas.find((y) => y.nombre === antes) ?? { nombre: antes, descripcion: '', esquema: {} }) : elegir(x.herramienta, o.herramientas, this.usadas)
      if (!h) continue
      this.elegidas.set(llave, h.nombre)
      this.usadas.push(h.nombre)
      llamadas.push({ id: id(f === 'anthropic' ? 'toolu_' : 'call_'), nombre: h.nombre, argumentos: paso.rota ? '{"a": ' : JSON.stringify(x.argumentos ?? argumentosDe(h.esquema)) })
    }
    // si la app pide una respuesta con forma (JSON con esquema), el texto se cambia por un JSON que calza
    const t = llamadas.length ? '' : paso.vacio ? '' : esquema ? JSON.stringify(argumentosDe(esquema, 'Listo')) : (paso.texto ?? 'Listo.')
    p.respuesta = llamadas.length ? { llamadas } : { texto: t }
    responder(f, res, o.stream, o.modelo || 'modelo-de-mentira', t, llamadas, uso)
    return true
  }
}

/** El esquema JSON que la app pide para la respuesta (salida estructurada), si pide uno. */
function esquemaDeSalida(c: Record<string, any>): unknown {
  return c?.response_format?.json_schema?.schema ?? c?.text?.format?.schema ?? (c?.format && typeof c.format === 'object' ? c.format : undefined) ?? c?.output_config?.format?.schema ?? undefined
}

function responder(f: Formato, res: ServerResponse, stream: boolean, modelo: string, t: string, llamadas: LlamadaIa[], uso: Uso) {
  const json = (j: unknown) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(j))
  const sse = (eventos: [string | null, unknown][], fin?: string) => {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
    for (const [e, d] of eventos) res.write(`${e ? `event: ${e}\n` : ''}data: ${JSON.stringify(d)}\n\n`)
    if (fin) res.write(`data: ${fin}\n\n`)
    res.end()
  }
  const creado = Math.floor(Date.now() / 1000)
  if (f === 'openai-chat') {
    const rid = id('chatcmpl-')
    const tc = llamadas.map((l, i) => ({ index: i, id: l.id, type: 'function', function: { name: l.nombre, arguments: l.argumentos } }))
    const usage = { prompt_tokens: uso.entrada, completion_tokens: uso.salida, total_tokens: uso.entrada + uso.salida }
    const fin = llamadas.length ? 'tool_calls' : 'stop'
    if (!stream) return void json({ id: rid, object: 'chat.completion', created: creado, model: modelo, choices: [{ index: 0, message: { role: 'assistant', content: llamadas.length ? null : t, ...(tc.length ? { tool_calls: tc.map(({ index: _, ...x }) => x) } : {}) }, finish_reason: fin }], usage })
    const trozo = (delta: unknown, finish: string | null = null, u?: unknown) => [null, { id: rid, object: 'chat.completion.chunk', created: creado, model: modelo, choices: [{ index: 0, delta, finish_reason: finish }], ...(u ? { usage: u } : {}) }] as [null, unknown]
    const ev: [string | null, unknown][] = [trozo({ role: 'assistant', content: '' })]
    if (t) for (const parte of t.match(/[\s\S]{1,20}/g) ?? []) ev.push(trozo({ content: parte }))
    for (const x of tc) ev.push(trozo({ tool_calls: [x] }))
    ev.push(trozo({}, fin))
    ev.push([null, { id: rid, object: 'chat.completion.chunk', created: creado, model: modelo, choices: [], usage }])
    return void sse(ev, '[DONE]')
  }
  if (f === 'openai-responses') {
    const rid = id('resp_')
    const salida = llamadas.length
      ? llamadas.map((l) => ({ type: 'function_call', id: id('fc_'), call_id: l.id, name: l.nombre, arguments: l.argumentos, status: 'completed' }))
      : [{ type: 'message', id: id('msg_'), role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: t, annotations: [] }] }]
    const r = { id: rid, object: 'response', created_at: creado, status: 'completed', model: modelo, output: salida, output_text: t, usage: { input_tokens: uso.entrada, output_tokens: uso.salida, total_tokens: uso.entrada + uso.salida } }
    if (!stream) return void json(r)
    const ev: [string, unknown][] = [['response.created', { type: 'response.created', response: { ...r, status: 'in_progress', output: [] } }]]
    salida.forEach((o, i) => {
      ev.push(['response.output_item.added', { type: 'response.output_item.added', output_index: i, item: o }])
      if (o.type === 'message') ev.push(['response.output_text.delta', { type: 'response.output_text.delta', output_index: i, content_index: 0, item_id: o.id, delta: t }])
      else ev.push(['response.function_call_arguments.delta', { type: 'response.function_call_arguments.delta', output_index: i, item_id: o.id, delta: (o as { arguments: string }).arguments }])
      ev.push(['response.output_item.done', { type: 'response.output_item.done', output_index: i, item: o }])
    })
    ev.push(['response.completed', { type: 'response.completed', response: r }])
    return void sse(ev)
  }
  if (f === 'anthropic') {
    const mid = id('msg_')
    const bloques = [...(t ? [{ type: 'text', text: t }] : []), ...llamadas.map((l) => ({ type: 'tool_use', id: l.id, name: l.nombre, input: seguro(l.argumentos) }))]
    const fin = llamadas.length ? 'tool_use' : 'end_turn'
    const usage = { input_tokens: uso.entrada, output_tokens: uso.salida, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }
    if (!stream) return void json({ id: mid, type: 'message', role: 'assistant', model: modelo, content: bloques, stop_reason: fin, stop_sequence: null, usage })
    const ev: [string, unknown][] = [['message_start', { type: 'message_start', message: { id: mid, type: 'message', role: 'assistant', model: modelo, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: uso.entrada, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } } }]]
    bloques.forEach((b, i) => {
      if (b.type === 'text') {
        ev.push(['content_block_start', { type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } }])
        ev.push(['content_block_delta', { type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: t } }])
      } else {
        const l = llamadas.find((x) => x.id === (b as { id: string }).id)!
        ev.push(['content_block_start', { type: 'content_block_start', index: i, content_block: { type: 'tool_use', id: l.id, name: l.nombre, input: {} } }])
        ev.push(['content_block_delta', { type: 'content_block_delta', index: i, delta: { type: 'input_json_delta', partial_json: l.argumentos } }])
      }
      ev.push(['content_block_stop', { type: 'content_block_stop', index: i }])
    })
    ev.push(['message_delta', { type: 'message_delta', delta: { stop_reason: fin, stop_sequence: null }, usage: { output_tokens: uso.salida } }])
    ev.push(['message_stop', { type: 'message_stop' }])
    return void sse(ev)
  }
  // ollama
  const mensaje = { role: 'assistant', content: t, ...(llamadas.length ? { tool_calls: llamadas.map((l) => ({ function: { name: l.nombre, arguments: seguro(l.argumentos) } })) } : {}) }
  const cierre = { model: modelo, created_at: new Date().toISOString(), done: true, done_reason: 'stop', prompt_eval_count: uso.entrada, eval_count: uso.salida }
  if (!stream) return void json({ ...cierre, message: mensaje })
  res.writeHead(200, { 'content-type': 'application/x-ndjson' })
  res.write(`${JSON.stringify({ model: modelo, created_at: cierre.created_at, message: mensaje, done: false })}\n`)
  res.end(`${JSON.stringify({ ...cierre, message: { role: 'assistant', content: '' } })}\n`)
}
const seguro = (s: string) => {
  try {
    return JSON.parse(s)
  } catch {
    return s
  }
}
