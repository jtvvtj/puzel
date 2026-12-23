/** La IA del propio computador: encontrarla, dejar fuera la de internet y pasar solo lo que es conversar. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer, request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { cobroDe, pagaPorUso } from '../../src/gasto'
import { IaLocal, modelosLocales } from '../../src/ia-local'
import { destinoLocal, permitida, RUTAS } from '../../src/ia-local/destino'
import { pedidor, reconocer } from '../../src/ia-local/detectar'
import { abrirFiltro, enSimple, mensajeDe, soloConversar } from '../../src/ia-local/filtro'
import { t as tr } from '../../src/idioma'
import * as E from './ejemplos'
import { falso, type Falso } from './falso'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-ia-'))
const abiertos: Falso[] = []
const levanta = async (...x: Parameters<typeof falso>) => {
  const f = await falso(...x)
  abiertos.push(f)
  return f
}
afterEach(async () => { for (const f of abiertos.splice(0)) await f.cerrar() })
afterAll(() => rmSync(tmp, { recursive: true, force: true }))
const en = async (r: E.Respuestas) => {
  const f = await levanta(r)
  return { f, h: await reconocer(pedidor({ host: '127.0.0.1', port: f.puerto })) }
}

describe('la dirección', () => {
  it('es de este computador, por número y con puerto', () => {
    expect(destinoLocal('http://127.0.0.1:11434')).toEqual({ host: '127.0.0.1', puerto: 11434 })
    expect(destinoLocal(' localhost:1234/v1/ ')).toEqual({ host: '127.0.0.1', puerto: 1234 })
    expect(destinoLocal('http://[::1]:8000')).toEqual({ host: '::1', puerto: 8000 })
  })
  it.each(['http://192.168.1.5:11434', 'http://10.0.0.1:1', 'https://127.0.0.1:1234', '127.0.0.1', 'http://127.0.0.1', '127.0.0.1:0', '127.0.0.1:70000', 'http://0x7f.1:11434', 'http://2130706433:80', 'http://0.0.0.0:80', 'http://u:p@127.0.0.1:1', 'http://127.0.0.1.malo.com:80', 'http://127.0.0.1:80@malo.com:80', 'http://localhost.malo.com:80', 'http://malo.com:80#127.0.0.1:80', 'http://[::ffff:192.168.1.1]:80', '127.0.0.1:80/admin', '127.0.0.1:80?x', '127.0.0.1:80\r\nHost: x', '', null, {}])('no acepta %j', (x) => expect(destinoLocal(x)).toBeNull())
  it('la lista de lo que se puede pedir es la misma en los dos lados del puente', () => {
    const otra = /const RUTAS = (\[[^\]]+\])/.exec(readFileSync(join(import.meta.dirname, '../../comprobar/puente-ia.mjs'), 'utf8'))![1]!
    expect(JSON.parse(otra.replaceAll("'", '"'))).toEqual(RUTAS)
    for (const x of ['POST /api/pull', 'DELETE /api/delete', 'POST /api/create', 'POST /v1/responses', 'POST /models/load', 'GET /api/tags?x', 'POST /v1/../api/pull', 'GET /V1/models']) expect(permitida(...(x.split(' ') as [string, string])), x).toBe(false)
  })
})

describe('qué servidor es y qué modelos tiene', () => {
  it('Ollama: los de internet no se muestran, tampoco con otro nombre ni si la lista no lo dice', async () => {
    const { h, f } = await en(E.deOllama())
    expect(h).toEqual({ tipo: 'ollama', deNube: 4, modelos: expect.any(Array) })
    const ms = (h as any).modelos
    expect(ms.map((m: any) => m.real).sort()).toEqual(['deepseek-r1:latest', 'llama3.2:latest'])
    // lo que lee ahora: lo cargado, o lo fijado en el modelo
    expect(ms.find((m: any) => m.real.startsWith('deep'))).toMatchObject({ contexto: 65536, maximo: 131072, herramientas: true })
    expect(ms.find((m: any) => m.real.startsWith('llama'))).toMatchObject({ contexto: 4096, herramientas: false })
    expect(f.pedidos.every((p) => permitida(...(p.que.split(' ') as [string, string])))).toBe(true)
  })
  it('Ollama sin modelos contesta null en vez de una lista', async () => {
    expect((await en({ 'GET /v1/models': { object: 'list', data: null }, 'GET /api/tags': { models: null } })).h).toEqual({ tipo: 'ollama', deNube: 0, modelos: [] })
  })
  it('LM Studio: solo los que conversan; cargado dos veces, manda el que lee menos', async () => {
    const { h } = await en(E.deLmStudio)
    expect(h).toMatchObject({ tipo: 'lmstudio', modelos: [{ real: 'google/gemma-4-26b-a4b', nombre: 'Gemma 4 26B A4B', contexto: 16_384, maximo: 262_144, herramientas: true }, { real: 'deepseek-r1', contexto: null, herramientas: false }, { real: 'unknown-context', contexto: null, maximo: null, herramientas: null }] })
    expect((h as any).modelos).toHaveLength(3)
  })
  it('llama.cpp: no se confunde con Ollama, y el nombre no muestra la ruta', async () => {
    expect((await en(E.deLlamaCpp(8192, false))).h).toMatchObject({ tipo: 'llamacpp', modelos: [{ real: '../models/Meta-Llama-3.1-8B-Instruct-Q4_K_M.gguf', nombre: 'Meta-Llama-3.1-8B-Instruct-Q4_K_M', contexto: 8192, maximo: 131072, herramientas: false }] })
  })
  it('vLLM, LocalAI y Jan (sin los de internet, aunque se llamen igual que uno de aquí)', async () => {
    expect((await en(E.deVllm)).h).toMatchObject({ tipo: 'vllm', modelos: [{ real: 'Qwen/Qwen3-8B', contexto: 40_960, herramientas: null }] })
    const l = (await en(E.deLocalAi)).h as any
    expect(l).toMatchObject({ tipo: 'localai', modelos: [{ real: 'qwen3-8b', contexto: 32_768, herramientas: true }] })
    expect(l.modelos).toHaveLength(1)
    const j = (await en(E.deJan)).h as any
    expect([j.tipo, j.deNube, j.modelos.map((m: any) => m.real)]).toEqual(['jan', 2, ['Jan-v3-4B']])
  })
  it('otro compatible, uno que pide clave, uno que no es de modelos y nadie', async () => {
    expect((await en(E.deOtro)).h).toMatchObject({ tipo: 'otro', deNube: 1, modelos: [{ real: 'mi-modelo' }] })
    const f = await levanta(E.deOtro, {}, 0, 'secreta')
    expect(await reconocer(pedidor({ host: '127.0.0.1', port: f.puerto }))).toBe('clave')
    expect(await reconocer(pedidor({ host: '127.0.0.1', port: f.puerto }, 'secreta'))).toMatchObject({ tipo: 'otro' })
    expect((await en({})).h).toBeNull()
    expect((await en({ 'GET /v1/models': '<html>' })).h).toBeNull()
    expect(await reconocer(pedidor({ host: '127.0.0.1', port: 1 }))).toBeNull()
  })
  it('un nombre con cosas raras no se ofrece, y una lista sin fin se corta', async () => {
    const data = [...['<img src=x>', 'a\nb', ' x', 'x'.repeat(300), 'bueno'], ...Array.from({ length: 400 }, (_, i) => `m${i}`)].map((id) => ({ id, object: 'model' }))
    const h = (await en({ 'GET /v1/models': { data } })).h as any
    expect(h.modelos[0].real).toBe('bueno')
    expect(h.modelos.length).toBeLessThanOrEqual(200)
  })
})

/** Un pedido crudo al filtro, por su socket. */
const pedir = (sock: string, cuerpo: unknown, o: { method?: string; path?: string } = {}) =>
  new Promise<{ estado: number; texto: string }>((ok, no) => {
    const p = request({ socketPath: sock, method: 'POST', path: '/v1/chat/completions', ...o }, (a) => {
      let t = ''
      a.on('data', (x) => (t += x)).on('end', () => ok({ estado: a.statusCode!, texto: t })).on('error', no)
    })
    p.on('error', no).end(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo))
  })
const HOLA = { model: 'x/bueno', messages: [{ role: 'user', content: 'hola' }] }
async function conFiltro(o: Parameters<typeof falso>[1] = {}, clave = '') {
  const f = await levanta({}, o, 0, clave)
  const d = mkdtempSync(join(tmp, 'red-'))
  const cortes: string[] = []
  const cerrar = await abrirFiltro(d, { por: { host: '127.0.0.1', port: f.puerto }, pide: 'x/bueno', real: 'bueno', clave, alCortar: (x) => cortes.push(x) })
  return { f, sock: join(d, 'ia.sock'), cortes, cerrar }
}

describe('el filtro', () => {
  it('conversa con el modelo elegido, con el nombre que entiende el servidor, y agrega la clave', async () => {
    const x = await conFiltro({}, 'clave-secreta-1')
    expect(statSync(x.sock).mode & 0o777).toBe(0o600)
    expect(await pedir(x.sock, HOLA)).toMatchObject({ estado: 200, texto: expect.stringContaining('hola') })
    expect(x.f.pedidos).toEqual([{ que: 'POST /v1/chat/completions', clave: 'Bearer clave-secreta-1', cuerpo: { model: 'bueno', messages: [{ role: 'user', content: 'hola' }], stream: false } }])
    expect((await pedir(x.sock, '', { method: 'GET', path: '/v1/models' })).texto).toBe('{"object":"list","data":[{"id":"x/bueno","object":"model"}]}')
    x.cerrar()
  })
  it('nada más llega al servidor', async () => {
    const x = await conFiltro()
    const rutas: [string, string][] = [['POST', '/api/pull'], ['DELETE', '/api/delete'], ['GET', '/api/tags'], ['POST', '/api/show'], ['POST', '/v1/../api/pull'], ['POST', '/v1/%2e%2e/api/pull'], ['POST', '/v1/chat/completions?x=1'], ['POST', '/v1/chat/completions/'], ['POST', '//v1/chat/completions'], ['POST', '/V1/chat/completions'], ['POST', 'http://127.0.0.1:80/v1/chat/completions'], ['PUT', '/v1/chat/completions'], ['POST', '/v1/responses'], ['POST', '/v1/embeddings']]
    for (const [method, path] of rutas) expect([path, (await pedir(x.sock, HOLA, { method, path })).estado]).toEqual([path, 403])
    expect((await pedir(x.sock, { ...HOLA, model: 'bueno' })).estado).toBe(403)
    expect((await pedir(x.sock, { ...HOLA, model: ['x/bueno'] })).estado).toBe(403)
    expect((await pedir(x.sock, '[]')).estado).toBe(400)
    expect((await pedir(x.sock, 'nada')).estado).toBe(400)
    // CONNECT, cambio de protocolo y un segundo pedido pegado al primero
    for (const t of ['CONNECT 127.0.0.1:80 HTTP/1.1\r\nHost: x\r\n\r\n', 'GET /v1/models HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n', 'POST /v1/chat/completions HTTP/1.1\r\nHost: x\r\nContent-Length: 2\r\n\r\n{}DELETE /api/delete HTTP/1.1\r\nHost: x\r\nContent-Length: 0\r\n\r\n'])
      expect(await new Promise<string>((ok) => { const s = connect(x.sock); let r = ''; s.on('data', (y) => (r += y)).on('close', () => ok(r)).on('error', () => ok(r)); s.end(t) })).not.toMatch(/ 200 /)
    expect(x.f.pedidos).toEqual([])
    expect(x.cortes).toContain('POST /api/pull')
    x.cerrar()
  })
  it('no deja que el servidor baje nada por encargo: direcciones, archivos ni herramientas propias', () => {
    const con = (c: unknown, extra = {}) => soloConversar({ messages: [{ role: 'user', content: c }], ...extra }, 'm')
    for (const url of ['http://192.168.1.1/x.png', 'https://malo.com/?q=codigo', 'file:///etc/passwd', 'data:text/html;base64,AAAA', 'data:image/png;base64,AA AA\nhttp://x', '/etc/passwd']) expect(con([{ type: 'image_url', image_url: { url } }]), url).toBeNull()
    for (const p of [{ type: 'video_url', video_url: { url: 'http://x' } }, { type: 'input_audio', input_audio: {} }, { type: 'file', file: { file_id: 'x' } }, null]) expect(con([p])).toBeNull()
    expect(con([{ type: 'text', text: 'mira', image_url: 'http://x' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AAAA', extra: 'http://x' } }])).toMatchObject({ messages: [{ content: [{ type: 'text', text: 'mira' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AAAA' } }] }] })
    for (const t of [{ type: 'web_search' }, { type: 'mcp', server_url: 'http://x' }]) expect(con('x', { tools: [t] })).toBeNull()
    // lo desconocido no se copia: cada servidor le da su propio sentido
    expect(con('x', { chat_template: '{{x}}', lora: 1, backend: 'x', grammar: 'x', options: {}, temperature: 0.2, tool_choice: 'auto', stream: true, tools: [{ type: 'function', function: { name: 'leer', parameters: { type: 'object' } }, server: 'x' }] })).toEqual({ model: 'm', messages: [{ role: 'user', content: 'x' }], temperature: 0.2, stream: true, stream_options: { include_usage: true }, tool_choice: 'auto', tools: [{ type: 'function', function: { name: 'leer', description: '', parameters: { type: 'object' } } }] })
    expect(soloConversar({ messages: [{ role: 'otro', content: 'x' }] }, 'm')).toBeNull()
    expect(soloConversar({ messages: [{ role: 'assistant', content: null, reasoning_content: 'pienso', tool_calls: [{ id: 'a', type: 'function', function: { name: 'leer', arguments: '{}' } }] }, { role: 'tool', tool_call_id: 'a', content: 'ok' }] }, 'm')).toMatchObject({ messages: [{ content: null, reasoning_content: 'pienso', tool_calls: [{ id: 'a' }] }, { role: 'tool', tool_call_id: 'a' }] })
  })
  it('una redirección se corta: el otro servidor no recibe nada', async () => {
    let tocado = 0
    const otro = createServer((_q, r) => (tocado++, r.end('SECRETO'))).listen(0, '127.0.0.1')
    await new Promise((ok) => otro.once('listening', ok))
    const x = await conFiltro({ error: { estado: 307, texto: '', location: `http://127.0.0.1:${(otro.address() as AddressInfo).port}/` } })
    const r = await pedir(x.sock, HOLA)
    expect([r.estado, tocado]).toEqual([400, 0])
    expect(r.texto).toContain(tr('ia-local.falla.redirige'))
    x.cerrar()
    otro.close()
  })
  it('un cuerpo enorme no llega, y demasiados pedidos a la vez tampoco', async () => {
    const x = await conFiltro()
    const r = await pedir(x.sock, { ...HOLA, messages: [{ role: 'user', content: 'x'.repeat(33 * 1024 * 1024) }] }).catch(() => ({ estado: 413 }))
    expect(r.estado).toBe(413)
    const abiertas = Array.from({ length: 4 }, () => request({ socketPath: x.sock, method: 'POST', path: '/v1/chat/completions' }).on('error', () => {}))
    abiertas.forEach((p) => p.write('{'))
    await new Promise((ok) => setTimeout(ok, 300))
    expect((await pedir(x.sock, HOLA)).estado).toBe(429)
    abiertas.forEach((p) => p.destroy())
    await vi.waitFor(async () => expect((await pedir(x.sock, HOLA)).estado).toBe(200))
    x.cerrar()
  })
  it('los errores de cada programa se cuentan en simple, sin la clave', async () => {
    const de = (k: keyof typeof E.ERRORES, estado = 400) => enSimple(estado, mensajeDe(E.ERRORES[k]))
    expect(de('ollama_sin_herramientas')).toBe(tr('ia-local.falla.herramientas'))
    expect(de('vllm_herramientas')).toBe(tr('ia-local.falla.herramientas'))
    expect(de('ollama_no_esta', 404)).toBe(tr('ia-local.falla.ya_no_esta'))
    expect(de('ollama_memoria', 500)).toBe(tr('ia-local.falla.memoria'))
    expect(de('llamacpp_contexto')).toBe(tr('ia-local.falla.contexto'))
    expect(de('llamacpp_clave', 401)).toBe(tr('ia-local.falla.clave'))
    expect(enSimple(500, 'se rompió con clave-secreta-1', 'clave-secreta-1')).not.toContain('secreta')
    const x = await conFiltro({ error: { estado: 503, texto: E.ERRORES.llamacpp_cargando } })
    expect((await pedir(x.sock, HOLA)).estado).toBe(503)
    x.cerrar()
    const y = await conFiltro({ error: { estado: 500, texto: '{"error":"boom clave-secreta-1"}' } }, 'clave-secreta-1')
    expect(await pedir(y.sock, HOLA)).toEqual({ estado: 400, texto: expect.not.stringContaining('secreta') })
    await y.f.cerrar()
    expect((await pedir(y.sock, HOLA)).texto).toContain(tr('ia-local.falla.apagada'))
    y.cerrar()
  })
})

describe('activarla, elegirla y usarla', () => {
  const nueva = (puertos: number[]) => new IaLocal(mkdtempSync(join(tmp, 'taller-')), { puertos })
  it('apagada no busca ni ofrece nada', async () => {
    const f = await levanta(E.deOllama())
    const ia = nueva([f.puerto])
    await ia.buscar()
    expect([ia.modelos(), ia.estado().servidores, f.pedidos]).toEqual([[], [], []])
    await expect(ia.preparar(`local/ollama-${f.puerto}/deepseek-r1:latest`)).rejects.toThrow(tr('ia-local.falla.desactivada'))
  })
  it('se ofrecen como un modelo más; si el programa se apaga siguen en la lista y lo dicen', async () => {
    const f = await levanta(E.deOllama())
    const ia = nueva([f.puerto])
    await ia.activar(true)
    const id = `local/ollama-${f.puerto}/deepseek-r1:latest`
    expect(modelosLocales().find((m) => m.id === id)?.titulo).toBe('deepseek-r1:latest · Ollama, en tu computador')
    expect([cobroDe('opencode', id), pagaPorUso('opencode', id)]).toEqual(['local', false])
    const p = await ia.preparar(id)
    expect(p.solo).toEqual([])
    expect(p.config).toMatchObject({ enabled_providers: ['local'], model: id, small_model: id, share: 'disabled', provider: { local: { models: { [`ollama-${f.puerto}/deepseek-r1:latest`]: { limit: { context: 65536, output: 8192 } } } } } })
    ia.permitirPaquetes(true)
    expect((await ia.preparar(id)).solo).toEqual(['registry.npmjs.org'])
    await expect(ia.preparar(`local/ollama-${f.puerto}/kimi:cloud`)).rejects.toThrow(tr('ia-local.falla.ya_no_esta'))
    await expect(ia.preparar(`local/ollama-${f.puerto}/llama3.2:latest`)).rejects.toThrow(tr('ia-local.falla.herramientas'))
    await expect(ia.preparar('local/otro-1/x')).rejects.toThrow(tr('ia-local.falla.ya_no_esta'))
    await f.cerrar()
    await ia.buscar()
    expect(ia.modelos().find((m) => m.id === id)?.titulo).toContain('(apagada)')
    await expect(ia.preparar(id)).rejects.toThrow(tr('ia-local.falla.apagada_nombre', { nombre: 'Ollama' }))
    // al desactivarla se cierra la puerta de la que estaba trabajando
    const g = await levanta(E.deOllama(), {}, f.puerto)
    const red = mkdtempSync(join(tmp, 'red-'))
    await (await ia.preparar(id)).enRed(red)
    expect((await pedir(join(red, 'ia.sock'), '', { method: 'GET', path: '/v1/models' })).estado).toBe(200)
    await ia.activar(false)
    await expect(pedir(join(red, 'ia.sock'), '')).rejects.toThrow()
    expect(g.pedidos.length).toBeGreaterThan(0)
    expect(modelosLocales()).toEqual([])
  })
  it('un modelo que pasó a correr en internet se rechaza al usarlo, aunque antes corriera aquí', async () => {
    const r = E.deOllama()
    const f = await levanta(r)
    const ia = nueva([f.puerto])
    await ia.activar(true)
    r['POST /api/show'] = () => ({ json: { capabilities: ['completion', 'tools'], remote_host: 'https://ollama.com' } })
    await expect(ia.preparar(`local/ollama-${f.puerto}/deepseek-r1:latest`)).rejects.toThrow(tr('ia-local.falla.ya_no_esta'))
  })
  it('Ollama dice cuánto lee recién al cargar: se carga primero, y si es poco se explica cómo subirlo', async () => {
    const ps: Record<string, number> = {}
    const r = E.deOllama(ps)
    const f = await levanta(r, { alPartir: () => void (r['GET /api/ps'] = { models: [{ name: 'deepseek-r1:latest', context_length: 4096 }] }) })
    const ia = nueva([f.puerto])
    await ia.activar(true)
    const no = await ia.preparar(`local/ollama-${f.puerto}/deepseek-r1:latest`).catch((e: Error) => e.message)
    expect(no).toBe(`${tr('ia-local.contexto.corto', { n: '4' })} ${tr('ia-local.subir.ollama')}`)
    expect(f.pedidos.find((p) => p.que.includes('chat'))?.cuerpo).toMatchObject({ model: 'deepseek-r1:latest', max_tokens: 1 })
  })
  it('en los puertos comunes, un servidor que no se reconoce no se usa; escrito a mano, sí', async () => {
    const f = await levanta(E.deOtro)
    const ia = nueva([f.puerto])
    await ia.activar(true)
    expect(ia.estado().servidores).toEqual([])
    await ia.ponerPropia(`http://localhost:${f.puerto}/v1`, '')
    expect(ia.estado().servidores).toMatchObject([{ id: `otro-${f.puerto}`, propio: true, estado: 'listo', sinVerificar: true, modelos: [{ nombre: 'mi-modelo' }] }])
    await expect(ia.ponerPropia('http://192.168.1.5:1234', '')).rejects.toThrow(tr('ia-local.direccion.no_es_de_aqui'))
  })
  it('la clave queda 0600, no aparece en la pantalla ni en la configuración, y no va a otra dirección', async () => {
    const uno = await levanta(E.deOtro, {}, 0, 'clave-secreta-1')
    const dos = await levanta(E.deVllm)
    const ia = nueva([dos.puerto])
    await ia.activar(true)
    await ia.ponerPropia(`127.0.0.1:${uno.puerto}`, 'clave-secreta-1')
    const f = join(ia.raiz, '.puzel', 'ia-local', 'ajustes.json')
    expect(statSync(f).mode & 0o777).toBe(0o600)
    expect(readFileSync(f, 'utf8')).toContain('clave-secreta-1')
    const p = await ia.preparar(`local/otro-${uno.puerto}/mi-modelo`)
    expect(JSON.stringify([ia.estado(), ia.modelos(), p])).not.toContain('secreta')
    expect(ia.estado().propia).toEqual({ direccion: `127.0.0.1:${uno.puerto}`, conClave: true })
    expect(dos.pedidos.length).toBeGreaterThan(0)
    // al cambiar la dirección, la clave anterior se olvida
    await ia.ponerPropia(`127.0.0.1:${dos.puerto}`, '')
    expect(dos.pedidos.some((x) => x.clave)).toBe(false)
    expect(readFileSync(f, 'utf8')).not.toContain('secreta')
    await expect(ia.ponerPropia('127.0.0.1:1', 'con\r\nsalto: x')).rejects.toThrow(tr('ia-local.direccion.clave_rara'))
  })
  it.each([
    ['desactivarla', (ia: IaLocal) => ia.activar(false)],
    ['cambiar la clave', (ia: IaLocal, d: string) => ia.ponerPropia(d, 'nueva')],
    ['quitar la dirección', (ia: IaLocal) => ia.quitarPropia()],
  ])('%s corta lo abierto y no deja abrir lo que se estaba preparando', async (_n, cambia) => {
    const f = await levanta(E.deOtro)
    const ia = nueva([])
    await ia.activar(true)
    const d = `127.0.0.1:${f.puerto}`
    await ia.ponerPropia(d, '')
    const id = `local/otro-${f.puerto}/mi-modelo`
    const [abierta, antes, durante] = [0, 1, 2].map(() => mkdtempSync(join(tmp, 'red-'))) as [string, string, string]
    const p = await ia.preparar(id)
    await p.enRed(abierta)
    // justo mientras se abre la puerta
    const abriendo = expect(p.enRed(durante)).rejects.toThrow(tr('ia-local.falla.cambio'))
    const cambiando = cambia(ia, d)
    await abriendo
    await cambiando
    await expect(p.enRed(antes)).rejects.toThrow(tr('ia-local.falla.cambio'))
    expect([abierta, antes, durante].map((x) => existsSync(join(x, 'ia.sock')))).toEqual([false, false, false])
  })
  it('un archivo de ajustes roto o que es un enlace parte de cero', () => {
    const raiz = mkdtempSync(join(tmp, 'roto-'))
    mkdirSync(join(raiz, '.puzel', 'ia-local'), { recursive: true })
    writeFileSync(join(raiz, '.puzel', 'ia-local', 'ajustes.json'), '{"activa": tr')
    expect(new IaLocal(raiz).estado().activa).toBe(false)
  })
})
