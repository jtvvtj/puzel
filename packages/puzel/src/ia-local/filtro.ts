/**
 * La única puerta de la IA encerrada hacia el modelo de este computador. Corre fuera del encierro y deja en su carpeta de
 * red un socket (ia.sock) que solo entiende un pedido: conversar con el modelo elegido. Lo demás que sabe hacer un
 * servidor (bajar, crear o borrar modelos) no pasa.
 *
 * El pedido se arma de nuevo con lo conocido. No basta con mirar la ruta: varios servidores (llama.cpp, vLLM, LocalAI)
 * bajan las imágenes que vengan como dirección, y eso le daría a la IA una salida a la red por mano del servidor.
 */
import { chmodSync, rmSync } from 'node:fs'
import { createServer, request, type RequestOptions, type ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import { join } from 'node:path'
import { t as tr } from '../idioma'
import { CONVERSAR } from './destino'

const TOPE = 32 * 1024 * 1024
/** Cada pedido puede ocupar mucha memoria de este lado: pocos a la vez. */
const A_LA_VEZ = 4
const CAMPOS = ['temperature', 'top_p', 'max_tokens', 'max_completion_tokens', 'stop', 'seed', 'presence_penalty', 'frequency_penalty', 'reasoning_effort', 'parallel_tool_calls'] as const

export interface PuertaIa {
  /** a dónde se conecta: {host, port}, o {socketPath, headers} por el puente de Windows y Mac */
  por: RequestOptions
  /** el nombre que usa la IA y el que entiende el servidor */
  pide: string
  real: string
  /** la clave del servidor, si pide: se agrega aquí, la IA no la ve */
  clave?: string
  alCortar?: (que: string) => void
}

const es = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x)
/** El mismo pedido con solo lo que hace falta para conversar; null si trae algo que no se deja pasar. */
export function soloConversar(c: Record<string, any>, real: string): Record<string, unknown> | null {
  if (!Array.isArray(c.messages)) return null
  const messages = c.messages.map((m) => {
    if (!es(m) || !['system', 'developer', 'user', 'assistant', 'tool'].includes(m.role)) return null
    const partes = Array.isArray(m.content)
      ? m.content.map((p: any) => {
          if (p?.type === 'text' && typeof p.text === 'string') return { type: 'text', text: p.text }
          const u = p?.type === 'image_url' ? p.image_url?.url : null
          // una imagen pegada sí; una dirección (http, file…) no
          return typeof u === 'string' && /^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]*$/i.test(u) ? { type: 'image_url', image_url: { url: u } } : null
        })
      : typeof m.content === 'string' ? m.content : m.content == null ? null : undefined
    if (partes === undefined || (Array.isArray(partes) && partes.includes(null))) return null
    const llamadas = Array.isArray(m.tool_calls) ? m.tool_calls.map((t: any) => ({ id: String(t?.id ?? ''), type: 'function', function: { name: String(t?.function?.name ?? ''), arguments: String(t?.function?.arguments ?? '') } })) : null
    return { role: m.role, content: partes, ...(llamadas ? { tool_calls: llamadas } : {}), ...Object.fromEntries(['tool_call_id', 'name', 'reasoning_content', 'reasoning'].filter((k) => typeof m[k] === 'string').map((k) => [k, m[k]])) }
  })
  if (messages.includes(null)) return null
  const tools = Array.isArray(c.tools) ? c.tools.map((t) => (es(t) && t.type === 'function' && es(t.function) ? { type: 'function', function: { name: String(t.function.name), description: String(t.function.description ?? ''), parameters: es(t.function.parameters) ? t.function.parameters : { type: 'object', properties: {} } } } : null)) : []
  // hay servidores con herramientas propias (buscar en internet, leer archivos): solo las que ejecuta OpenCode
  if (tools.includes(null)) return null
  const elige = ['auto', 'none', 'required'].includes(c.tool_choice) ? c.tool_choice : es(c.tool_choice) && c.tool_choice.type === 'function' ? { type: 'function', function: { name: String(c.tool_choice.function?.name ?? '') } } : undefined
  const suelto = (v: unknown) => ['string', 'number', 'boolean'].includes(typeof v) || (Array.isArray(v) && v.every((x) => typeof x === 'string'))
  return {
    model: real,
    messages,
    ...(tools.length ? { tools, ...(elige ? { tool_choice: elige } : {}) } : {}),
    ...Object.fromEntries(CAMPOS.filter((k) => suelto(c[k])).map((k) => [k, c[k]])),
    ...(c.stream === true ? { stream: true, stream_options: { include_usage: true } } : { stream: false }),
  }
}

/** Lo que respondió mal el servidor, en simple. Los textos que se buscan son los de cada programa (ver ejemplos.ts). */
export function enSimple(estado: number, dicho: string, clave = ''): string {
  const sin = clave ? dicho.replaceAll(clave, '…') : dicho
  if (/exceed_context_size|context[_ ](length|size|window)|maximum context|too many tokens/i.test(sin)) return tr('ia-local.falla.contexto')
  if (/does not support tools|enable-auto-tool-choice|tool.?call.?parser|--jinja/i.test(sin)) return tr('ia-local.falla.herramientas')
  if (estado === 401 || estado === 403) return tr('ia-local.falla.clave')
  if (estado === 404 || /model\b.{0,200}\bnot found/i.test(sin)) return tr('ia-local.falla.ya_no_esta')
  if (/out of memory|more system memory|insufficient (memory|resources)|\bvram\b/i.test(sin)) return tr('ia-local.falla.memoria')
  return tr('ia-local.falla.otra', { que: sin.replace(/\s+/g, ' ').trim().slice(0, 200) || String(estado) })
}
/** El mensaje de un error: {error:{message}}, {error:'…'}, {message} o el texto tal cual. */
export function mensajeDe(t: string): string {
  try {
    const j = JSON.parse(t)
    const e = j?.error
    return [e?.type, e?.message ?? (typeof e === 'string' ? e : (j?.message ?? j?.detail))].filter((x) => typeof x === 'string').join(': ')
  } catch {
    return t.startsWith('<') ? '' : t
  }
}

export async function abrirFiltro(carpeta: string, o: PuertaIa): Promise<() => void> {
  const no = (r: ServerResponse, estado: number, que: string) => {
    if (r.headersSent) return void r.destroy()
    r.writeHead(estado, { 'content-type': 'application/json', connection: 'close' }).end(JSON.stringify({ error: { message: que, type: 'puzel' } }))
  }
  const prohibido = (r: ServerResponse, que: string) => (o.alCortar?.(que), no(r, 403, tr('ia-local.falla.no_permitido')))
  let ahora = 0
  const srv = createServer({ maxHeaderSize: 16_384 }, async (q, r) => {
    r.on('error', () => {})
    // la ruta exacta: sin «..», sin parámetros ni codificada
    if (q.method === 'GET' && q.url === '/v1/models') return void r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ object: 'list', data: [{ id: o.pide, object: 'model' }] }))
    if (q.method !== 'POST' || q.url !== CONVERSAR) return prohibido(r, `${q.method} ${String(q.url).slice(0, 80).replace(/[^\w/.:-]/g, '?')}`)
    if (ahora >= A_LA_VEZ) return no(r, 429, tr('ia-local.falla.muchos'))
    ahora++
    r.on('close', () => void ahora--)
    const partes: Buffer[] = []
    let n = 0
    try {
      for await (const x of q) {
        if ((n += (x as Buffer).length) > TOPE) return no(r, 413, tr('ia-local.falla.grande'))
        partes.push(x as Buffer)
      }
    } catch {
      return
    }
    let c: unknown
    try {
      c = JSON.parse(Buffer.concat(partes).toString('utf8'))
    } catch {}
    if (!es(c)) return no(r, 400, tr('ia-local.falla.no_permitido'))
    if (c.model !== o.pide) return prohibido(r, 'otro modelo')
    const limpio = soloConversar(c, o.real)
    if (!limpio) return prohibido(r, 'algo que no es conversar')
    const datos = Buffer.from(JSON.stringify(limpio))
    const p = request({ ...o.por, method: 'POST', path: CONVERSAR, agent: false, headers: { ...o.por.headers, 'content-type': 'application/json', 'content-length': datos.length, ...(o.clave ? { authorization: `Bearer ${o.clave}` } : {}) } }, (a) => {
      const estado = a.statusCode ?? 502
      if (estado >= 300 && estado < 400) return a.resume(), o.alCortar?.('redirección'), no(r, 400, tr('ia-local.falla.redirige'))
      if (estado !== 200) {
        let t = ''
        a.setEncoding('utf8').on('data', (x: string) => (t = (t + x).slice(0, 64_000)))
        // 503: todavía está cargando el modelo, y OpenCode espera y repite. Lo demás no mejora repitiéndolo: con 5xx
        // OpenCode insistía más de un minuto antes de contarlo
        return void a.on('error', () => r.destroy()).on('end', () => (estado === 503 ? no(r, 503, tr('ia-local.falla.cargando')) : no(r, 400, enSimple(estado, mensajeDe(t), o.clave))))
      }
      r.writeHead(200, { 'content-type': /^text\/event-stream/.test(String(a.headers['content-type'])) ? 'text/event-stream' : 'application/json' })
      a.on('error', () => r.destroy()).on('close', () => a.complete || r.destroy())
      a.pipe(r)
    })
    p.on('error', () => no(r, 400, tr('ia-local.falla.apagada')))
    r.on('close', () => p.destroy())
    p.end(datos)
  })
  srv.on('upgrade', (_q, s: Socket) => s.destroy()).on('connect', (_q, s: Socket) => s.destroy()).on('clientError', (_e, s) => s.destroy())
  // mandar el pedido es rápido; pensar la respuesta puede tomar muchos minutos y no tiene tope aquí
  srv.requestTimeout = 120_000
  srv.timeout = 0
  const f = join(carpeta, 'ia.sock')
  await new Promise<void>((ok, mal) => srv.once('error', mal).listen(f, ok))
  chmodSync(f, 0o600)
  return () => {
    srv.close()
    srv.closeAllConnections()
    rmSync(f, { force: true })
  }
}
