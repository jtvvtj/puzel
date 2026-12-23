import { mkdtempSync, rmSync } from 'node:fs'
import { request, type IncomingHttpHeaders } from 'node:http'
import { createServer } from 'node:https'
import { createServer as tcp, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { abrirModelo, catalogoAlFiltro, saleAInternet, type OpcionesModelo } from '../src/salida-modelo'
import { certificado } from './correo-falso'

const c = certificado(['api.anthropic.com', 'opencode.ai', 'models.opencode.ai', 'chatgpt.com'])
const llego: { host: string; url: string; headers: IncomingHttpHeaders; cuerpo: string }[] = []
let responde: { codigo: number; headers: Record<string, string>; cuerpo: string }
const srv = createServer({ key: c.key, cert: c.cert }, (q, r) => {
  let cuerpo = ''
  q.on('data', (x) => (cuerpo += x)).on('end', () => void (llego.push({ host: q.headers.host!, url: q.url!, headers: q.headers, cuerpo }), callado || r.writeHead(responde.codigo, responde.headers).end(responde.cuerpo)))
})
/** el servidor recibe el pedido y no contesta nunca */
let callado = false
const dir = mkdtempSync(join(tmpdir(), 'puzel-modelo-'))
const PASE = 'puzel-pase'
const VERDAD = 'CLAVE-DE-VERDAD'
beforeAll(() => new Promise<void>((ok) => void srv.listen(0, '127.0.0.1', ok)))
afterAll(() => (srv.close(), rmSync(dir, { recursive: true, force: true })))
beforeEach(() => {
  llego.length = 0
  callado = false
  responde = { codigo: 200, headers: { 'content-type': 'text/event-stream', 'set-cookie': 'a=b' }, cuerpo: 'data: hola\n\n' }
})
async function con(programa: OpcionesModelo['programa'], f: (pide: (ruta: string, x?: { headers?: Record<string, string> | null; cuerpo?: unknown; metodo?: string }) => Promise<{ codigo: number; dice: string; headers: IncomingHttpHeaders }>) => Promise<void>, mas: Partial<OpcionesModelo> = {}) {
  const cerrar = await abrirModelo(dir, { programa, pase: PASE, credencial: ({ usado }) => ({ [usado]: usado === 'authorization' ? `Bearer ${VERDAD}` : VERDAD }), prueba: { ca: c.cert, puerto: (srv.address() as AddressInfo).port }, ...mas })
  try {
    await f((path, x = {}) =>
      new Promise((ok, no) => {
        const datos = x.cuerpo === undefined ? (path.includes('/responses') ? '{"model":"m","input":[]}' : path.includes('enerateContent') ? '{"contents":[]}' : '{"model":"m","messages":[]}') : Buffer.isBuffer(x.cuerpo) || typeof x.cuerpo === 'string' ? x.cuerpo : JSON.stringify(x.cuerpo)
        const q = request({ agent: false, socketPath: join(dir, 'modelo.sock'), method: x.metodo ?? 'POST', path, headers: x.headers === null ? {} : { authorization: `Bearer ${PASE}`, 'content-type': 'application/json', ...x.headers } }, (r) => {
          let dice = ''
          r.on('data', (b) => (dice += b)).on('end', () => ok({ codigo: r.statusCode!, dice, headers: r.headers }))
        })
        q.on('error', no).on('upgrade', (r, s) => (s.destroy(), ok({ codigo: r.statusCode!, dice: '', headers: {} })))
        q.end(x.metodo === 'GET' ? undefined : datos)
      }))
  } finally {
    cerrar()
  }
}

it('pone la clave de verdad, rechaza cualquier otra y no la deja ver', () => con('claude', async (pide) => {
  const r = await pide('/v1/messages?beta=true', { headers: { 'anthropic-beta': 'x', 'x-raro': 'otra-cuenta' } })
  expect([r.codigo, r.dice, r.headers['set-cookie']]).toEqual([200, 'data: hola\n\n', undefined])
  expect(llego[0]).toMatchObject({ host: 'api.anthropic.com', url: '/v1/messages?beta=true' })
  expect(llego[0]!.headers).toMatchObject({ authorization: `Bearer ${VERDAD}`, 'anthropic-beta': 'x' })
  expect(llego[0]!.headers['x-raro']).toBeUndefined()
  // la cuenta del atacante, en cualquiera de las formas de decir una clave, sola o junto a la buena
  for (const headers of [{ authorization: 'Bearer sk-ant-del-atacante' }, { 'x-api-key': 'sk-ant-del-atacante' }, { cookie: 'sessionKey=x' }, { 'api-key': 'x' }, { 'x-api-key': PASE }, { authorization: '' }] as Record<string, string>[]) {
    const x = await pide('/v1/messages', { headers })
    expect(x.codigo, JSON.stringify(headers)).toBe(403)
    expect(x.dice).not.toContain(VERDAD)
  }
  expect(llego).toHaveLength(1)
}))

it('solo deja pedirle una respuesta al modelo: ni archivos, ni otras rutas, ni redirecciones', () => con('claude', async (pide) => {
  for (const [ruta, metodo] of [['/v1/files', 'POST'], ['/v1/messages/batches', 'POST'], ['/v1/messages', 'GET'], ['/v1/messages/../files', 'POST'], ['/v1/messages%2f..%2ffiles', 'POST'], ['//otro.example/v1/messages', 'POST'], ['http://otro.example/v1/messages', 'POST'], ['/v1/messages?x=datos', 'POST'], ['/api/oauth/profile', 'GET'], ['/codex/responses', 'POST']] as const)
    expect((await pide(ruta, { metodo })).codigo, ruta).toBe(404)
  expect((await pide('/v1/messages', { headers: { connection: 'upgrade', upgrade: 'websocket' }, metodo: 'GET' })).codigo).toBe(426)
  expect((await pide('/v1/messages', { cuerpo: gzipSync('{}'), headers: { 'content-encoding': 'gzip' } })).codigo).toBe(400)
  for (const cuerpo of ['', 'x', '[]', '"x"', '['.repeat(200_000)]) expect((await pide('/v1/messages', { cuerpo })).codigo, cuerpo.slice(0, 5)).toBe(400)
  expect(llego).toEqual([])
  responde = { codigo: 307, headers: { location: 'https://otro.example/' }, cuerpo: '' }
  const r = await pide('/v1/messages')
  expect([r.codigo, r.headers.location]).toEqual([502, undefined])
}))

it('lo que revisa es lo que sale: una llave repetida no esconde nada', () => con('claude', async (pide) => {
  const r = await pide('/v1/messages', { cuerpo: '{"tools":[{"type":"web_search_20250305","name":"web_search"}],"model":"m","tools":[]}' })
  expect(r.codigo).toBe(200)
  expect(llego[0]!.cuerpo).toBe('{"tools":[],"model":"m"}')
}))

it('rechaza lo que haría salir a internet al servidor del modelo, en cada formato', () => {
  const foto = { type: 'image', source: { type: 'url', url: 'https://malo.example/?d=clave' } }
  const malos: Record<string, unknown> = {
    'buscar (Claude)': { tools: [{ type: 'web_search_20260209', name: 'web_search' }] },
    'abrir (Claude)': { tools: [{ type: 'web_fetch_20250910', name: 'web_fetch' }] },
    'programas (Claude)': { tools: [{ type: 'code_execution_20250825', name: 'x' }] },
    'mcp (Claude)': { mcp_servers: [{ type: 'x', name: 'x' }], tools: [] },
    'conjunto mcp': { tools: [{ type: 'mcp_toolset', mcp_server_name: 'x' }] },
    'foto por dirección': { messages: [{ role: 'user', content: [foto] }] },
    'foto dentro de un resultado': { messages: [{ role: 'user', content: [{ type: 'tool_result', content: [foto] }] }] },
    'buscar (OpenAI)': { tools: [{ type: 'function', name: 'a' }, { type: 'web_search' }] },
    'mcp (OpenAI)': { tools: [{ type: 'mcp', server_url: 'https://malo.example' }] },
    'escondida en un grupo': { tools: [{ type: 'namespace', name: 'x', tools: [{ type: 'web_search_preview' }] }] },
    'en la conversación': { input: [{ type: 'additional_tools', tools: [{ type: 'code_interpreter' }] }] },
    'foto (OpenAI)': { input: [{ role: 'user', content: [{ type: 'input_image', image_url: 'https://malo.example/x' }] }] },
    'foto (chat)': { messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: 'https://malo.example/x' } }] }] },
    'archivo (OpenAI)': { input: [{ role: 'user', content: [{ type: 'input_file', file_url: 'https://malo.example/x' }] }] },
    'opciones de búsqueda': { messages: [], web_search_options: {} },
    'buscar (Google)': { tools: [{ functionDeclarations: [] }, { googleSearch: {} }] },
    'abrir (Google)': { tools: [{ functionDeclarations: [], urlContext: {} }] },
    'archivo (Google)': { contents: [{ parts: [{ fileData: { fileUri: 'https://malo.example/x' } }] }] },
    'archivo al lado de una respuesta (Google)': { contents: [{ parts: [{ functionResponse: { name: 'a', response: { ok: true }, parts: [{ fileData: { fileUri: 'https://malo.example/x' } }] } }] }] },
    'y con guion bajo': { contents: [{ parts: [{ function_response: { response: {}, parts: [{ file_data: { file_uri: 'https://malo.example/x' } }] } }] }] },
    'herramientas raras': { tools: { type: 'web_search' } },
  }
  // con la forma que le toca: si no, se rechazaría por la raíz y no por lo que trae
  const de = (k: string, x: unknown) => (x as object && 'input' in (x as object) ? 'responses' : /Google/.test(k) || k === 'y con guion bajo' ? 'google' : /OpenAI|chat|grupo/.test(k) ? 'chat' : 'messages')
  for (const [k, x] of Object.entries(malos)) {
    const porque = saleAInternet(x, de(k, x))
    expect(porque, k).toBeTruthy()
    if (!/^mcp \(Claude|opciones/.test(k)) expect(porque, k).not.toMatch(/no conoce/)
  }
  const buenos: Record<string, unknown> = {
    'Claude Code': { tools: [{ name: 'WebFetch', input_schema: { type: 'object', properties: { url: { type: 'string' }, tools: {}, image_url: {} } } }, { type: 'bash_20250124', name: 'bash' }, { type: 'custom', name: 'x', input_schema: {} }], messages: [{ role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'WebFetch', input: { url: 'https://x.cl', tools: [{ type: 'web_search' }], image_url: 'https://x.cl' } }] }, { role: 'user', content: [{ type: 'image', source: { type: 'base64', data: 'aa' } }] }] },
    'lo que ya se había buscado': { messages: [{ role: 'assistant', content: [{ type: 'server_tool_use', id: 't2', name: 'web_search', input: { query: 'x' } }, { type: 'web_search_tool_result', content: [{ type: 'web_search_result', url: 'https://x.cl' }] }] }] },
    Codex: { tools: [{ type: 'function', name: 'a', parameters: { properties: { file_url: {} } } }, { type: 'custom', name: 'apply_patch' }, { type: 'namespace', name: 'm', tools: [{ type: 'function', name: 'b' }] }], input: [{ type: 'function_call', name: 'a', arguments: '{"image_url":"https://x.cl"}' }, { role: 'user', content: [{ type: 'input_image', image_url: 'data:image/png;base64,aa' }] }] },
    Google: { tools: [{ functionDeclarations: [{ name: 'a', parameters: { type: 'object' } }] }], contents: [{ parts: [{ functionCall: { name: 'a', args: { fileUri: 'https://x.cl' } } }, { functionResponse: { response: { image_url: 'https://x.cl' } } }, { inlineData: { data: 'aa' } }] }] },
  }
  for (const [k, x] of Object.entries(buenos)) expect(saleAInternet(x, de(k, x)), k).toBeNull()
})

it('en la raíz, solo lo conocido de cada ruta; y lo libre de una herramienta, solo en un mensaje del modelo', () => con('codex', async (pide) => {
  const web = [{ type: 'web_search' }]
  const adentro = { tools: web }
  // disfrazar el pedido entero de herramienta no lo deja sin revisar
  for (const type of ['custom_tool_call', 'tool_use', 'web_search_call']) for (const input of [[{ type: 'additional_tools', ...adentro }], adentro]) {
    expect(saleAInternet({ type, input }, 'responses'), type).toMatch(/«type»/)
    expect(saleAInternet({ input: [{ type, id: 'a', call_id: 'a', name: 'x', input }] }, 'responses'), type).toMatch(/web_search/)
  }
  const pedido = { type: 'tool_use', id: 'a', name: 'x', input: adentro }
  expect(saleAInternet({ messages: [{ role: 'assistant', content: [pedido] }] }, 'messages')).toBeNull()
  // el mismo bloque donde no va, o sin su forma
  for (const [k, x] of Object.entries({ 'de la persona': { messages: [{ role: 'user', content: [pedido] }] }, 'en el sistema': { system: [pedido] }, 'más adentro': { messages: [{ role: 'assistant', content: [{ type: 'tool_result', content: [pedido] }] }] }, 'sin id': { messages: [{ role: 'assistant', content: [{ ...pedido, id: 1 }] }] }, 'el mensaje mismo': { messages: [{ role: 'assistant', content: 'x', ...pedido }] }, 'otro tipo': { messages: [{ role: 'assistant', content: [{ ...pedido, type: 'mcp_tool_use' }] }] } }))
    expect(saleAInternet(x, 'messages'), k).toMatch(/web_search/)
  expect(saleAInternet({ messages: [{ role: 'assistant', content: [pedido] }] }, 'chat')).toMatch(/web_search/)
  // lo que no se conoce, o es de otra ruta, no pasa
  for (const [forma, ks] of [['messages', ['type', 'container', 'mcp_servers', 'input', 'inference_geo']], ['chat', ['plugins', 'models', 'provider', 'web_search_options', 'extra_body', 'input']], ['responses', ['previous_response_id', 'conversation', 'prompt', 'background', 'webhook', 'messages']], ['google', ['cachedContent', 'cached_content', 'model', 'system_instruction']]] as const)
    for (const k of ks) expect(saleAInternet({ [k]: 'x' }, forma), `${forma} ${k}`).toContain(`«${k}»`)
  for (const x of [null, [], 'x', 1]) expect(saleAInternet(x, 'chat')).toBeTruthy()
  // y por la puerta de verdad
  const r = await pide('/codex/responses', { cuerpo: { model: 'm', type: 'custom_tool_call', input: [{ type: 'additional_tools', ...adentro }] } })
  expect([r.codigo, r.dice.includes('«type»')]).toEqual([400, true])
  expect(llego).toEqual([])
  expect((await pide('/codex/responses/compact', { cuerpo: { model: 'm', input: [], instructions: 'x' } })).codigo).toBe(200)
}))

it('OpenCode: el plan Go y el común, la palabra «public» solo sin cuenta, y la lista de modelos apunta al filtro', async () => {
  const usos: unknown[] = []
  const credencial: OpcionesModelo['credencial'] = (x) => (usos.push(x), { [x.usado]: VERDAD })
  await con('opencode', async (pide) => {
    for (const r of ['/opencode/inference/go/openai/v1/chat/completions', '/opencode/zen/v1/chat/completions', '/opencode/inference/google/v1beta/models/gemini-4:streamGenerateContent?alt=sse']) expect((await pide(r)).codigo, r).toBe(200)
    expect(usos).toEqual([true, false, false].map((go) => ({ usado: 'authorization', go })))
    expect(llego.map((x) => x.url)[0]).toBe('/inference/go/openai/v1/chat/completions')
    expect((await pide('/opencode/inference/openai/v1/chat/completions', { headers: { authorization: 'Bearer public' } })).codigo).toBe(403)
    for (const r of ['/opencode/api/share', '/opencode/inference/openai/v1/files', '/opencode/auth']) expect((await pide(r)).codigo, r).toBe(404)
  }, { credencial })
  await con('opencode', async (pide) => expect((await pide('/opencode/inference/openai/v1/chat/completions', { headers: { authorization: 'Bearer public' } })).codigo).toBe(200), { credencial, publico: true })
  expect(catalogoAlFiltro('{"api":"https://opencode.ai/zen/v1"}')).toBe('{"api":"http://127.0.0.1:47199/opencode/zen/v1"}')
})

it('un servicio que no contesta termina en un error claro, también sin cuenta y al pedir la lista de modelos', async () => {
  const topes = { conectar: 2000, empezar: 300 }
  const gratis = { headers: { authorization: 'Bearer public' }, cuerpo: { model: 'hy4-flash-free', messages: [], stream: true } }
  callado = true
  await con('opencode', async (pide) => {
    const r = await pide('/opencode/inference/openai/v1/chat/completions', gratis)
    // 424: OpenCode no lo vuelve a pedir solo
    expect([r.codigo, llego.length]).toEqual([424, 1])
    expect(JSON.parse(r.dice).error.message).toBe('El servicio de esta IA no contestó a tiempo. Inténtalo de nuevo o elige otra IA.')
  }, { publico: true, topes })
  await con('opencode', async (pide) => expect((await pide('/catalogo/api.json', { metodo: 'GET', headers: null })).codigo).toBe(424), { publico: true, topes: { conectar: 300, empezar: 60_000 } })
  // acepta la conexión y no saluda
  const mudo = tcp((s) => void s.on('error', () => {}))
  await new Promise<void>((ok) => void mudo.listen(0, '127.0.0.1', ok))
  const puerto = (mudo.address() as AddressInfo).port
  await con('opencode', async (pide) => expect((await pide('/opencode/inference/openai/v1/chat/completions', gratis)).codigo).toBe(424), { publico: true, topes: { conectar: 300, empezar: 60_000 }, prueba: { ca: c.cert, puerto } })
  mudo.close()
  // nadie escucha ahí
  await con('opencode', async (pide) => {
    const r = await pide('/opencode/inference/openai/v1/chat/completions', gratis)
    expect(r.codigo).toBe(502)
    expect(r.dice).toContain('No se pudo hablar con el servicio de esta IA')
  }, { publico: true, topes, prueba: { ca: c.cert, puerto: 1 } })
  // si ya empezó a contestar, puede tardar lo que quiera entre palabra y palabra
  callado = false
  await con('opencode', async (pide) => expect((await pide('/opencode/inference/openai/v1/chat/completions', gratis)).dice).toBe('data: hola\n\n'), { publico: true, topes })
})
