/**
 * El paso al servidor del modelo, para las sesiones que pueden leer el correo de la persona. En vez de un túnel que
 * Puzel no puede mirar, el programa (Claude Code, OpenCode o Codex, sin modificarlo) habla con una dirección de su propio
 * encierro (comprobar/salida.mjs), que llega a este filtro por un socket. El filtro corre afuera y:
 *
 * - Pone la credencial. Adentro solo hay un pase inventado para esa sesión: un pedido con cualquier otra clave se
 *   rechaza, así que nada puede salir hacia la cuenta de otra persona en el mismo servidor.
 * - Deja solo pedirle una respuesta al modelo (y contar palabras): ni subir archivos, ni compartir, ni otras rutas.
 * - Rechaza lo que haría que el servidor saliera a internet por su cuenta: sus herramientas web, sus programas, los MCP
 *   remotos y las imágenes o documentos «por dirección».
 *
 * El pedido se entiende y se escribe de nuevo: lo que sale es lo que se revisó. No sigue redirecciones.
 */
import { createServer, type IncomingMessage, type OutgoingHttpHeaders, type ServerResponse } from 'node:http'
import { request } from 'node:https'
import { rmSync } from 'node:fs'
import { join } from 'node:path'

/** El puerto dentro del encierro, que tiene su propia red (el mismo que en comprobar/salida.mjs). */
export const PUERTO_MODELO = 47_199
export const DIRECCION_MODELO = `http://127.0.0.1:${PUERTO_MODELO}`
const TOPE = 64 * 1024 * 1024

export type Programa = 'claude' | 'opencode' | 'codex'
/** Los encabezados con la credencial de verdad. `usado`: en cuál venía el pase inventado; `go`: el plan Go de OpenCode. */
export type Credencial = (x: { usado: string; go: boolean }) => OutgoingHttpHeaders | Promise<OutgoingHttpHeaders>
export interface OpcionesModelo {
  programa: Programa
  /** lo único que se acepta como clave desde adentro */
  pase: string
  credencial: Credencial
  /** OpenCode sin cuenta: vale también la palabra «public», que es como pide los modelos gratis */
  publico?: boolean
  /** solo para las pruebas: un servidor de mentira en este computador */
  prueba?: { ca: string; puerto: number }
  /** hasta cuándo se espera (ms): conectar, y que el servidor empiece a contestar */
  topes?: { conectar: number; empezar: number }
}

/** Empezar a contestar puede tardar varios minutos: hay modelos que piensan antes de la primera palabra. */
const TOPES = { conectar: 20_000, empezar: 5 * 60_000 }

/** Por dónde se le habla a cada servidor. La ruta se compara entera, ya sin parámetros. */
const RUTAS: Record<Programa, { metodo: 'GET' | 'POST'; de: RegExp; host: string; a: (ruta: string) => string }[]> = {
  claude: [{ metodo: 'POST', de: /^\/v1\/messages(\/count_tokens)?$/, host: 'api.anthropic.com', a: (r) => r }],
  codex: [
    { metodo: 'POST', de: /^\/codex\/responses(\/compact)?$/, host: 'chatgpt.com', a: (r) => `/backend-api${r}` },
    { metodo: 'GET', de: /^\/codex\/models$/, host: 'chatgpt.com', a: (r) => `/backend-api${r}` },
  ],
  opencode: [
    { metodo: 'POST', de: /^\/opencode\/(inference|zen)(\/go)?(\/openai|\/anthropic|\/google)?\/v1(beta)?\/(chat\/completions|responses|messages|models\/[a-z0-9][a-z0-9.-]{0,80}:(streamG|g)enerateContent)$/, host: 'opencode.ai', a: (r) => r.slice('/opencode'.length) },
    { metodo: 'GET', de: /^\/catalogo\/api\.json$/, host: 'models.opencode.ai', a: () => '/api.json' },
  ],
}
const PARAMETROS = /^(alt=sse|beta=true|client_version=[\w.-]{1,40})$/
const DE_CLAVE = ['authorization', 'x-api-key', 'x-goog-api-key', 'api-key', 'cookie', 'proxy-authorization']
/** Los encabezados que mandan estos programas. Lo demás no pasa: podría ser otra forma de decir una clave. */
const PASAN = /^(accept|accept-encoding|content-type|user-agent|anthropic-(version|beta|dangerous-direct-browser-access)|x-app|x-stainless-[a-z-]+|x-claude-code-[a-z-]+|x-client-request-id|x-opencode-(session|request|client|project)|x-session-(id|affinity)|x-parent-session-id|session[_-]id|thread[_-]id|conversation[_-]id|originator|version|openai-beta|x-codex-[a-z-]+|x-responsesapi-[a-z-]+|x-openai-(subagent|memgen-request)|x-oai-[a-z-]+)$/
const VUELVEN = /^(content-type|content-encoding|cache-control|retry-after|retry-after-ms|request-id|x-request-id|x-should-retry|anthropic-[a-z0-9-]+|x-ratelimit-[a-z0-9-]+|x-codex-[a-z0-9-]+|openai-[a-z-]+|x-models-etag|x-reasoning-included|x-oai-request-id|cf-ray)$/

/** El catálogo de OpenCode dice a qué dirección va cada modelo: las del servidor de OpenCode pasan a ser las del filtro. */
export const catalogoAlFiltro = (texto: string) => texto.replaceAll('https://opencode.ai/', `${DIRECCION_MODELO}/opencode/`)

type Forma = 'messages' | 'chat' | 'responses' | 'google'
/**
 * Lo que puede traer la raíz de un pedido, según a quién se le habla. Lo que no está aquí se rechaza: un campo nuevo puede
 * ser otra forma de que el servidor salga a internet, o de leer algo guardado allá (una conversación o un pedido de otra
 * cuenta). Salió de lo que mandan de verdad los tres programas y de los ajustes que saben poner.
 */
const RAIZ: Record<Forma, ReadonlySet<string>> = {
  messages: new Set('model messages system tools tool_choice max_tokens stream temperature top_p top_k stop_sequences metadata thinking context_management output_config cache_control service_tier speed fallbacks'.split(' ')),
  chat: new Set('model messages tools tool_choice parallel_tool_calls max_tokens max_completion_tokens stream stream_options temperature top_p top_k min_p frequency_penalty presence_penalty stop seed response_format reasoning reasoning_effort reasoning_split verbosity thinking enable_thinking thinking_budget chat_template_args chat_template_kwargs prompt_cache_key usage'.split(' ')),
  responses: new Set('model input instructions tools tool_choice parallel_tool_calls max_output_tokens stream stream_options temperature top_p store include reasoning text truncation service_tier metadata client_metadata prompt_cache_key prompt_cache_options prompt_cache_retention safety_identifier'.split(' ')),
  google: new Set('contents systemInstruction tools toolConfig generationConfig safetySettings serviceTier'.split(' ')),
}
const formaDe = (ruta: string): Forma => (ruta.includes('/responses') ? 'responses' : ruta.endsWith('/chat/completions') ? 'chat' : ruta.endsWith('enerateContent') ? 'google' : 'messages')

/** Las herramientas que hace el programa, aquí. Las que haría el servidor (buscar, abrir páginas, correr programas) no. */
const HACE_EL_PROGRAMA = /^(function|custom|local_shell|apply_patch|namespace|tool_search|((bash|text_editor|memory)|tool_search_tool_(bm25|regex))_\d{8})$/
/** Lo que un modelo escribe o recibe de una herramienta son datos suyos, no órdenes para el servidor. */
const SON_DATOS = new Set(['input_schema', 'parameters', 'arguments', 'args', 'schema'])
const esDato = (x: unknown) => typeof x === 'string' && /^data:/i.test(x)

/** Por qué no puede salir este pedido, o null si solo le habla al modelo. */
export function saleAInternet(cuerpo: unknown, forma: Forma): string | null {
  if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) return 'algo que Puzel no entiende'
  const rara = Object.keys(cuerpo).find((k) => !RAIZ[forma].has(k))
  if (rara !== undefined) return `«${rara.replace(/[^\w.-]/g, '?').slice(0, 40)}», que Puzel no conoce`
  const herramientas = (x: unknown): string | null => {
    if (!Array.isArray(x)) return x === undefined || x === null ? null : 'herramientas que Puzel no entiende'
    for (const t of x as Record<string, unknown>[]) {
      if (!t || typeof t !== 'object') return 'herramientas que Puzel no entiende'
      // Google las agrupa: { functionDeclarations: [...] }; cualquier otra llave es una herramienta suya
      const deGoogle = Object.keys(t).length > 0 && Object.keys(t).every((k) => k === 'functionDeclarations' || k === 'function_declarations')
      if (deGoogle) continue
      if (t.type === undefined ? !t.name || !t.input_schema : !(typeof t.type === 'string' && HACE_EL_PROGRAMA.test(t.type))) return `la herramienta «${String(t.type ?? Object.keys(t)[0]).replace(/[^\w.-]/g, '?').slice(0, 40)}» del servidor`
      const adentro = t.tools === undefined ? null : herramientas(t.tools)
      if (adentro) return adentro
    }
    return null
  }
  const ver = (x: unknown): string | null => {
    if (!x || typeof x !== 'object') return null
    if (Array.isArray(x)) {
      for (const y of x) {
        const r = ver(y)
        if (r) return r
      }
      return null
    }
    const o = x as Record<string, unknown>
    if (o.type === 'url' || (o.type === 'file' && typeof o.url === 'string' && !esDato(o.url))) return 'un archivo por dirección'
    for (const [k, v] of Object.entries(o)) {
      if (v === null || v === undefined || SON_DATOS.has(k)) continue
      if (k === 'tools') {
        const r = herramientas(v)
        if (r) return r
        continue
      }
      if (/^(mcp_servers|container|web_search_options|plugins|search_parameters|webhook)$/.test(k)) return `«${k}»`
      if (/^(image|file|video|audio)_?(url|uri)$/i.test(k)) {
        const u = typeof v === 'object' ? (v as Record<string, unknown>).url : v
        if (!esDato(u)) return 'un archivo por dirección'
        continue
      }
      // de lo que contestó una herramienta (Google) solo `response` es libre: al lado puede venir un archivo por dirección
      const suelto = (k === 'functionResponse' || k === 'function_response') && !Array.isArray(v) && typeof v === 'object' ? { ...v, response: undefined } : v
      const r = ver(suelto)
      if (r) return r
    }
    return null
  }
  // lo que el modelo escribió para una herramienta es libre solo donde de verdad va: en un bloque de un mensaje suyo
  const { messages, ...resto } = cuerpo as Record<string, unknown>
  return ver(resto) ?? ver(forma === 'messages' && Array.isArray(messages) ? messages.map(sinPedidos) : messages)
}
/** Un mensaje, sin lo que el modelo le pidió a sus herramientas. */
function sinPedidos(m: unknown): unknown {
  const { role, content } = (m ?? {}) as { role?: unknown; content?: unknown }
  if (role !== 'assistant' || !Array.isArray(content)) return m
  const esPedido = (b: Record<string, unknown> | null) => (b?.type === 'tool_use' || b?.type === 'server_tool_use') && typeof b.id === 'string' && typeof b.name === 'string'
  return { ...(m as object), content: content.map((b) => (esPedido(b) ? { ...b, input: undefined } : b)) }
}

async function leer(q: IncomingMessage): Promise<Buffer | null> {
  const p: Buffer[] = []
  let n = 0
  for await (const x of q) {
    n += (x as Buffer).length
    if (n > TOPE) return null
    p.push(x as Buffer)
  }
  return Buffer.concat(p)
}

/** Deja el filtro escuchando en la carpeta de red del encierro (adentro: /tmp/red/modelo.sock). Devuelve cómo cerrarlo. */
export async function abrirModelo(carpeta: string, o: OpcionesModelo): Promise<() => void> {
  const no = (r: ServerResponse, codigo: number, porque: string) => {
    if (r.headersSent) return void r.destroy()
    decir(r, codigo, `Puzel no dejó pasar este pedido al modelo: ${porque}.`)
  }
  const decir = (r: ServerResponse, codigo: number, message: string) => {
    if (r.headersSent) return void r.destroy()
    r.writeHead(codigo, { 'content-type': 'application/json', 'x-should-retry': 'false' }).end(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message } }))
  }
  const atender = async (q: IncomingMessage, r: ServerResponse) => {
    const [camino = '', params, ...mas] = String(q.url).split('?')
    const ruta = RUTAS[o.programa].find((x) => x.metodo === q.method && x.de.test(camino))
    if (!ruta || mas.length || (params && !params.split('&').every((x) => PARAMETROS.test(x)))) return no(r, 404, 'esa ruta no es para pedirle una respuesta')
    // la clave: el pase de esta sesión, en un solo encabezado, o nada en el catálogo (que es público)
    const claves = DE_CLAVE.filter((k) => q.headers[k] !== undefined)
    const bien = claves.every((k) => {
      const v = String(q.headers[k]).replace(/^Bearer /i, '')
      // el pase de Codex tiene forma de JWT y el de la sesión va al final
      return k !== 'cookie' && (v === o.pase || (o.publico && v === 'public') || (o.programa === 'codex' && v.split('.').length === 3 && v.split('.')[2] === o.pase))
    })
    const catalogo = camino === '/catalogo/api.json'
    if (!bien || (catalogo ? claves.length > 0 : claves.length !== 1)) return no(r, 403, 'traía una clave que no es la de esta sesión')
    if (q.headers['content-encoding']) return no(r, 400, 'venía comprimido y no se puede revisar')
    let datos: Buffer | null = null
    if (q.method === 'POST') {
      const crudo = await leer(q)
      if (!crudo) return no(r, 413, 'es demasiado grande')
      let cuerpo: unknown
      let sale: string | null
      try {
        cuerpo = JSON.parse(crudo.toString('utf8'))
        sale = saleAInternet(cuerpo, formaDe(camino))
      } catch {
        sale = 'algo que Puzel no entiende'
      }
      if (sale) return no(r, 400, `pedía ${sale}, y desde esta app el servidor no puede salir a internet`)
      datos = Buffer.from(JSON.stringify(cuerpo))
    }
    const headers: OutgoingHttpHeaders = {}
    for (const [k, v] of Object.entries(q.headers)) if (PASAN.test(k) && !(catalogo && k === 'accept-encoding')) headers[k] = v
    if (!catalogo) Object.assign(headers, await o.credencial({ usado: claves[0]!, go: /^\/opencode\/(inference|zen)\/go\//.test(camino) }))
    if (datos) headers['content-length'] = datos.length
    const p = request({ host: o.prueba ? '127.0.0.1' : ruta.host, port: o.prueba?.puerto ?? 443, servername: ruta.host, ...(o.prueba ? { ca: o.prueba.ca } : {}), method: q.method, path: `${ruta.a(camino)}${params ? `?${params}` : ''}`, headers: { ...headers, host: ruta.host } }, async (a) => {
      clearTimeout(reloj)
      a.on('error', () => r.destroy())
      const codigo = a.statusCode ?? 502
      if (codigo >= 300 && codigo < 400) return a.resume(), no(r, 502, 'el servidor quiso mandarlo a otra parte')
      const vuelven = Object.fromEntries(Object.entries(a.headers).filter(([k]) => VUELVEN.test(k)))
      if (!catalogo) return void (r.writeHead(codigo, vuelven), r.flushHeaders(), a.pipe(r))
      a.setTimeout(o.topes?.conectar ?? TOPES.conectar, () => a.destroy())
      const t = await leer(a).catch(() => null)
      if (!t) return no(r, 502, 'no llegó la lista de modelos')
      r.writeHead(codigo, { 'content-type': 'application/json' }).end(catalogoAlFiltro(t.toString('utf8')))
    })
    // sin esto, un servidor que acepta y se queda callado deja a la persona esperando sin saber por qué
    const { conectar, empezar } = o.topes ?? TOPES
    // 424: OpenCode insiste solo con 408, 409, 429 y 5xx, y volver a esperar lo mismo no ayuda
    const rendirse = () => (decir(r, 424, 'El servicio de esta IA no contestó a tiempo. Inténtalo de nuevo o elige otra IA.'), p.destroy())
    let reloj = setTimeout(rendirse, conectar)
    p.on('socket', (s) => {
      const ya = () => (clearTimeout(reloj), (reloj = setTimeout(rendirse, catalogo ? conectar : empezar)))
      // una conexión que se vuelve a usar ya está lista
      if (s.connecting) s.once('secureConnect', ya)
      else ya()
    })
    p.on('error', () => (clearTimeout(reloj), r.destroyed || r.writableEnded || decir(r, 502, 'No se pudo hablar con el servicio de esta IA. Revisa tu conexión a internet.')))
    r.on('close', () => (clearTimeout(reloj), p.destroy()))
    p.end(datos ?? undefined)
  }
  const srv = createServer({ maxHeaderSize: 64 * 1024 }, (q, r) => {
    r.on('error', () => {})
    atender(q, r).catch((e: unknown) => no(r, 502, e instanceof Error && e.message ? e.message : 'falta la sesión'))
  })
  // Codex prueba primero con un WebSocket: ahí no se podría revisar cada pedido
  srv.on('upgrade', (_q, s) => s.end('HTTP/1.1 426 Upgrade Required\r\nconnection: close\r\ncontent-length: 0\r\n\r\n'))
  srv.on('connect', (_q, s) => s.destroy()).on('clientError', (_e, s) => s.destroy())
  // el modelo puede pensar varios minutos antes de la primera palabra
  srv.timeout = 0
  srv.requestTimeout = 0
  const f = join(carpeta, 'modelo.sock')
  await new Promise<void>((ok, mal) => srv.once('error', mal).listen(f, ok))
  return () => (srv.close(), srv.closeAllConnections(), rmSync(f, { force: true }))
}
