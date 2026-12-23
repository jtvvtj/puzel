import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { marcarLeido, quitarMarca } from '../src/correo-leido'
import { Chats, frase, hunks, LectorClaude, LectorOpencode, menuParaIa, revertir, type Evento } from '../src/chat'
import { ponerIdioma, t } from '../src/idioma'
import { Taller } from '../src/taller'

const antes = process.env.PATH
const tmp = mkdtempSync(join(tmpdir(), 'puzel-chat-'))
const bin = join(tmp, 'bin')
const registro = join(tmp, 'args.log')
beforeAll(() => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  mkdirSync(bin)
  // Claude Code falso: habla stream-json, pide permiso si no está en acceptEdits, cambia src/page.tsx y cobra de a 1 centavo (acumulado)
  writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node
const fs = require('node:fs'), rl = require('node:readline')
fs.appendFileSync(${JSON.stringify(registro)}, 'claude ' + process.argv.slice(2).join(' ') + '\\n')
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n')
const pide = process.argv.includes('default')
let total = 0, n = 0, espera = null
const ses = process.argv.includes('--resume') ? process.argv[process.argv.indexOf('--resume') + 1] : 'ses-claude-1'
rl.createInterface({ input: process.stdin }).on('line', (l) => {
  const e = JSON.parse(l)
  if (e.type === 'control_request') return out({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: {} } })
  if (e.type === 'control_response') return espera && espera(e.response.response)
  if (e.type !== 'user') return
  n++
  out({ type: 'system', subtype: 'init', session_id: ses })
  out({ type: 'stream_event', event: { type: 'message_start', message: { id: 'm' + n } } })
  out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hola ' } } })
  out({ type: 'stream_event', event: { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'mundo' } } })
  out({ type: 'assistant', message: { id: 'm' + n, content: [{ type: 'text', text: 'Hola mundo' }] } })
  const cual = /toca:(\\S+)/.exec(JSON.stringify(e.message.content).replace(/"/g, ' '))?.[1] ?? 'src/page.tsx'
  const f = process.cwd() + '/' + cual
  const input = { file_path: f, old_string: 'viejo', new_string: 'nuevo' }
  out({ type: 'assistant', message: { id: 'h' + n, content: [{ type: 'tool_use', id: 't' + n, name: 'Edit', input }] } })
  const seguir = (r) => {
    if (r.behavior === 'deny') out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't' + n, is_error: true, content: 'no' }] } })
    else {
      const original = fs.readFileSync(f, 'utf8')
      fs.writeFileSync(f, original.replace('viejo', 'nuevo'))
      out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't' + n, content: 'ok' }] }, tool_use_result: { filePath: f, originalFile: original, structuredPatch: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-viejo', '+nuevo'] }] } })
    }
    total += 0.01
    out({ type: 'result', subtype: 'success', total_cost_usd: total })
  }
  if (pide) { espera = seguir; out({ type: 'control_request', request_id: 'p' + n, request: { subtype: 'can_use_tool', tool_name: 'Edit', input } }) }
  else seguir({ behavior: 'allow' })
})
`)
  // OpenCode falso: «serve» con /event, sesiones, prompt_async y permisos
  writeFileSync(join(bin, 'opencode'), `#!/usr/bin/env node
const fs = require('node:fs'), http = require('node:http')
fs.appendFileSync(${JSON.stringify(registro)}, 'opencode ' + process.argv.slice(2).join(' ') + ' ' + (process.env.OPENCODE_CONFIG_CONTENT || '') + ' sinProyecto=' + (process.env.OPENCODE_DISABLE_PROJECT_CONFIG || '') + '\\n')
const oyentes = new Set()
const ev = (e) => oyentes.forEach((r) => r.write('data: ' + JSON.stringify(e) + '\\n\\n'))
const pide = JSON.parse(process.env.OPENCODE_CONFIG_CONTENT || '{}').permission?.edit === 'ask'
let esperando = null, k = 0
const cuerpo = (q) => new Promise((ok) => { let b = ''; q.on('data', (c) => b += c); q.on('end', () => ok(b ? JSON.parse(b) : {})) })
const s = http.createServer(async (q, r) => {
  if (q.url === '/event') { r.writeHead(200, { 'content-type': 'text/event-stream' }); oyentes.add(r); r.write('data: ' + JSON.stringify({ type: 'server.connected', properties: {} }) + '\\n\\n'); return }
  const j = (x) => r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(x))
  if (q.method === 'POST' && q.url === '/session') return j({ id: 'ses_falsa' })
  if (q.method === 'GET' && q.url.startsWith('/session/')) fs.appendFileSync(${JSON.stringify(registro)}, 'sigue=' + q.url.slice(9) + '\\n')
  if (q.method === 'GET' && q.url.startsWith('/session/')) return q.url === '/session/ses_falsa' ? j({ id: 'ses_falsa' }) : r.writeHead(404).end('{}')
  if (q.url.startsWith('/permission/')) { const b = await cuerpo(q); j(true); return esperando && esperando(b.reply) }
  if (q.url.endsWith('/prompt_async')) {
    const b = await cuerpo(q)
    r.writeHead(204).end()
    k++
    // «insiste:<veces>» o «agotado»: lo que dice OpenCode cuando el servicio de la IA falla y él vuelve a pedir
    const falla = /insiste:(\\d+)|agotado/.exec(b.parts[0].text)
    if (falla) {
      const status = (attempt) => ev({ type: 'session.status', properties: { sessionID: 'ses_falsa', status: { type: 'retry', attempt, message: falla[1] ? 'Service Unavailable' : 'Free usage exceeded, subscribe to Go', next: Date.now() + 2000, ...(falla[1] ? {} : { action: { reason: 'free_tier_limit' } }) } } })
      for (let i = 1; i <= Number(falla[1] || 1); i++) status(i)
      if (!falla[1] || Number(falla[1]) >= 6) return
    }
    const S = 'ses_falsa', f = process.cwd() + '/' + (/toca:(\\S+)/.exec(b.parts[0].text)?.[1] ?? 'src/page.tsx')
    ev({ type: 'message.updated', properties: { sessionID: S, info: { id: 'msg_u', role: 'user', sessionID: S } } })
    ev({ type: 'message.part.updated', properties: { sessionID: S, part: { id: 'prt_u', messageID: 'msg_u', sessionID: S, type: 'text', text: b.parts[0].text } } })
    ev({ type: 'session.status', properties: { sessionID: S, status: { type: 'busy' } } })
    ev({ type: 'message.updated', properties: { sessionID: S, info: { id: 'msg_a' + k, role: 'assistant', sessionID: S, cost: 0 } } })
    ev({ type: 'message.part.updated', properties: { sessionID: S, part: { id: 'prt_t' + k, messageID: 'msg_a' + k, sessionID: S, type: 'text', text: '' } } })
    ev({ type: 'message.part.delta', properties: { sessionID: S, messageID: 'msg_a' + k, partID: 'prt_t' + k, field: 'text', delta: 'Lo cambio' } })
    ev({ type: 'message.part.updated', properties: { sessionID: S, part: { id: 'prt_t' + k, messageID: 'msg_a' + k, sessionID: S, type: 'text', text: 'Lo cambio.' } } })
    const hacer = (reply) => {
      if (reply !== 'reject') fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('viejo', 'nuevo'))
      const state = reply === 'reject' ? { status: 'error', input: { filePath: f }, error: 'rechazado' } : { status: 'completed', input: { filePath: f }, output: 'ok', metadata: { filediff: { file: f, patch: 'Index: x\\n--- x\\n+++ x\\n@@ -1,1 +1,1 @@\\n-viejo\\n+nuevo\\n' } } }
      ev({ type: 'message.part.updated', properties: { sessionID: S, part: { id: 'prt_e', callID: 'call' + k, messageID: 'msg_a' + k, sessionID: S, type: 'tool', tool: 'edit', state } } })
      ev({ type: 'message.updated', properties: { sessionID: S, info: { id: 'msg_a' + k, role: 'assistant', sessionID: S, cost: 0 } } })
      ev({ type: 'session.idle', properties: { sessionID: S } })
    }
    if (pide) { esperando = hacer; ev({ type: 'permission.asked', properties: { id: 'per_' + k, sessionID: S, permission: 'edit', patterns: [f.slice(process.cwd().length + 1)], metadata: { filepath: f, diff: '-viejo\\n+nuevo' } } }) }
    else hacer('once')
    return
  }
  r.writeHead(404).end('{}')
})
s.listen(0, '127.0.0.1', () => console.log('opencode server listening on http://127.0.0.1:' + s.address().port))
`)
  chmodSync(join(bin, 'claude'), 0o755)
  chmodSync(join(bin, 'opencode'), 0o755)
  process.env.PATH = `${bin}:${antes}`
})
afterAll(() => {
  process.env.PATH = antes
  delete process.env.PUZEL_SIN_ENCIERRO
})

function unaApp(raiz: string, id = 'velas') {
  const d = join(raiz, id)
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(d, 'src'))
  writeFileSync(join(d, 'src', 'page.tsx'), 'viejo\n')
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Velas', tipo: 'tienda', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
  return d
}
const esperar = async (f: () => boolean) => {
  for (let i = 0; i < 200 && !f(); i++) await new Promise((ok) => setTimeout(ok, 50))
  expect(f()).toBe(true)
}

it('Claude Code: texto en vivo, pasos, cambio con diff, costo por mensaje, seguir la conversación y deshacer', async () => {
  const raiz = join(tmp, 'claude')
  const d = unaApp(raiz)
  const ganchos: string[] = []
  const c = new Chats(new Taller(raiz), { antesDeMensaje: (id) => ganchos.push(`antes ${id}`), despuesDeMensaje: (id, r) => ganchos.push(`despues ${id} ${r.archivos.join()} ${r.costo.toFixed(2)}`), puedeGastar: () => true })
  const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku' })
  const vivos: string[] = []
  c.escuchar('velas', conv.id, (l) => vivos.push(l))
  await c.enviar('velas', conv.id, { texto: 'Cambia la portada', adjuntos: [{ tipo: 'archivo', ruta: 'src/page.tsx' }] })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'fin'))
  const v = c.ver('velas', conv.id)
  const tipos = v.eventos.map((e) => e.tipo)
  expect(tipos).toEqual(['usuario', 'texto', 'paso', 'cambio', 'fin'])
  const [texto, paso, cambio, fin] = v.eventos.slice(1) as [Extract<Evento, { tipo: 'texto' }>, Extract<Evento, { tipo: 'paso' }>, Extract<Evento, { tipo: 'cambio' }>, Extract<Evento, { tipo: 'fin' }>]
  expect([texto.texto, paso.frase, paso.estado, cambio.archivo, cambio.diff, cambio.deshacible]).toEqual(['Hola mundo', 'Cambié src/page.tsx', 'listo', 'src/page.tsx', '@@ -1,1 +1,1 @@\n-viejo\n+nuevo', true])
  expect([fin.archivos, fin.costo]).toEqual([['src/page.tsx'], 0.01])
  expect(v.sesion).toBe('ses-claude-1')
  expect(vivos[0]).toContain('"tipo":"todo"')
  expect(vivos.filter((l) => l.includes('"tipo":"texto"')).length).toBe(2) // llegó a pedazos
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('nuevo\n')

  // el segundo mensaje usa el mismo programa: el costo no se cuenta dos veces
  writeFileSync(join(d, 'src', 'page.tsx'), 'viejo\n')
  await c.enviar('velas', conv.id, { texto: 'otra vez' })
  await esperar(() => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'fin').length === 2)
  expect(c.ver('velas', conv.id).costo).toBeCloseTo(0.02)
  expect(ganchos).toEqual(['antes velas', 'despues velas src/page.tsx 0.01', 'antes velas', 'despues velas src/page.tsx 0.01'])
  const log = readFileSync(registro, 'utf8')
  expect(log).toContain('--permission-prompt-tool stdio')
  expect(log).toContain('--permission-mode default')

  // deshacer el último cambio; el primero ya no se puede (el archivo cambió después)
  const cambios = c.ver('velas', conv.id).eventos.filter((e): e is Extract<Evento, { tipo: 'cambio' }> => e.tipo === 'cambio')
  c.deshacer('velas', conv.id, { cambio: cambios[1]!.id })
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('viejo\n')
  expect(() => c.deshacer('velas', conv.id, { cambio: cambios[1]!.id })).toThrow()
  expect(() => c.deshacer('velas', conv.id, { cambio: cambios[0]!.id })).toThrow('cambió después')

  // otra vez, después de cerrar: sigue la misma conversación del programa
  c.cerrar()
  await c.enviar('velas', conv.id, { texto: 'sigue' })
  await esperar(() => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'fin').length === 3)
  expect(readFileSync(registro, 'utf8')).toContain('--resume ses-claude-1')
  expect(c.lista('velas').conversaciones.map((x) => x.titulo)).toEqual(['Cambia la portada'])
  c.cerrar()
}, 30_000)

it('Claude Code: pide permiso y respeta el «No»; el tope de gasto no deja empezar', async () => {
  const raiz = join(tmp, 'permiso')
  const d = unaApp(raiz)
  let puede = true
  const c = new Chats(new Taller(raiz), { puedeGastar: () => puede })
  const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku', permisos: 'preguntar' })
  await c.enviar('velas', conv.id, { texto: 'Cambia' })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'permiso'))
  const p = c.ver('velas', conv.id).eventos.find((e) => e.tipo === 'permiso')! as Extract<Evento, { tipo: 'permiso' }>
  expect(p.frase).toBe('¿Puedo cambiar src/page.tsx?')
  c.permiso('velas', conv.id, { permiso: p.id, si: false })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'fin'))
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('viejo\n')
  expect(c.ver('velas', conv.id).eventos.find((e) => e.tipo === 'paso')).toMatchObject({ estado: 'fallo' })
  expect(() => c.permiso('velas', conv.id, { permiso: p.id, si: true })).toThrow('ya no está esperando')
  puede = false
  await expect(c.enviar('velas', conv.id, { texto: 'más' })).rejects.toThrow('tope de gasto')
  c.cerrar()
}, 30_000)

it('en «cambios» lo normal no se pregunta y lo delicado sí, con Claude Code y con OpenCode', async () => {
  for (const [agente, modelo] of [['claude', 'haiku'], ['opencode', 'opencode/muse-ember-1.1-free']] as const) {
    const raiz = join(tmp, `delicados-${agente}`)
    const d = unaApp(raiz)
    writeFileSync(join(d, '.envrc'), 'viejo\n')
    writeFileSync(join(d, '.gitignore'), 'viejo\n')
    const c = new Chats(new Taller(raiz))
    const conv = c.nueva('velas', { agente, modelo, permisos: 'cambios' })
    const van = (t: string) => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === t).length
    await c.enviar('velas', conv.id, { texto: 'cambia toca:src/page.tsx' })
    await esperar(() => van('fin') === 1)
    await c.enviar('velas', conv.id, { texto: 'cambia toca:.gitignore' })
    await esperar(() => van('fin') === 2)
    expect([agente, van('permiso'), readFileSync(join(d, 'src', 'page.tsx'), 'utf8'), readFileSync(join(d, '.gitignore'), 'utf8')]).toEqual([agente, 0, 'nuevo\n', 'nuevo\n'])
    await c.enviar('velas', conv.id, { texto: 'cambia toca:.envrc' })
    await esperar(() => van('permiso') === 1)
    const p = c.ver('velas', conv.id).eventos.find((e) => e.tipo === 'permiso')! as Extract<Evento, { tipo: 'permiso' }>
    expect(p.frase).toBe('¿Puedo cambiar .envrc?')
    c.permiso('velas', conv.id, { permiso: p.id, si: false })
    await esperar(() => van('fin') === 3)
    expect(readFileSync(join(d, '.envrc'), 'utf8')).toBe('viejo\n')
    c.cerrar()
  }
}, 60_000)

it('OpenCode serve: por el puente llegan texto, permiso, cambio y fin; «No» no cambia nada', async () => {
  const raiz = join(tmp, 'opencode')
  const d = unaApp(raiz)
  const c = new Chats(new Taller(raiz))
  const conv = c.nueva('velas', { agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free', permisos: 'preguntar' })
  await c.enviar('velas', conv.id, { texto: 'Cambia la portada' })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'permiso'))
  const p = c.ver('velas', conv.id).eventos.find((e) => e.tipo === 'permiso')! as Extract<Evento, { tipo: 'permiso' }>
  expect(p.frase).toBe('¿Puedo cambiar src/page.tsx?')
  c.permiso('velas', conv.id, { permiso: p.id, si: true })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'fin'))
  const v = c.ver('velas', conv.id)
  expect(v.eventos.map((e) => e.tipo)).toEqual(['usuario', 'texto', 'permiso', 'paso', 'cambio', 'fin'])
  expect(v.eventos.find((e) => e.tipo === 'texto')).toMatchObject({ texto: 'Lo cambio.' })
  expect(v.eventos.find((e) => e.tipo === 'cambio')).toMatchObject({ archivo: 'src/page.tsx', mas: 1, menos: 1, deshacible: true })
  expect(v.sesion).toBe('ses_falsa')
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('nuevo\n')
  expect(readFileSync(registro, 'utf8')).toContain('"edit":"ask"')
  // deshacer: revierte el parche
  c.deshacer('velas', conv.id, { cambio: (v.eventos.find((e) => e.tipo === 'cambio') as Extract<Evento, { tipo: 'cambio' }>).id })
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('viejo\n')
  // segundo mensaje: «No»
  await c.enviar('velas', conv.id, { texto: 'otra' })
  await esperar(() => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'permiso').length === 2)
  const p2 = c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'permiso')[1] as Extract<Evento, { tipo: 'permiso' }>
  c.permiso('velas', conv.id, { permiso: p2.id, si: false })
  await esperar(() => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'fin').length === 2)
  expect(readFileSync(join(d, 'src', 'page.tsx'), 'utf8')).toBe('viejo\n')
  c.cerrar()
}, 30_000)

it('detener corta el mensaje y deja los permisos sin contestar en «No»', async () => {
  const raiz = join(tmp, 'detener')
  unaApp(raiz)
  const c = new Chats(new Taller(raiz))
  const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku', permisos: 'preguntar' })
  await c.enviar('velas', conv.id, { texto: 'Cambia' })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'permiso'))
  expect(c.ocupado('velas')).toBe(conv.id)
  await expect(c.enviar('velas', conv.id, { texto: 'y esto' })).rejects.toThrow('todavía está respondiendo')
  await c.detener('velas', conv.id)
  const v = c.ver('velas', conv.id)
  expect([v.trabajando, v.eventos.find((e) => e.tipo === 'permiso')?.respuesta, v.eventos.at(-1)]).toMatchObject([false, 'no', { tipo: 'fin', detenido: true }])
  c.cerrar()
}, 30_000)

it('lo que la IA dice no saca a Puzel de la app, y los adjuntos tampoco', async () => {
  const raiz = join(tmp, 'seguro')
  unaApp(raiz)
  const c = new Chats(new Taller(raiz))
  const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku' })
  await expect(c.enviar('velas', conv.id, { texto: 'x', adjuntos: [{ tipo: 'archivo', ruta: '../../etc/passwd' }] })).rejects.toThrow()
  await expect(c.enviar('velas', conv.id, { texto: 'x', adjuntos: [{ tipo: 'imagen', mime: 'text/html', datos: 'AAAA' }] })).rejects.toThrow('imagen')
  expect(() => c.ver('velas', 'c../../x')).toThrow('no existe')
  expect(() => c.nueva('velas', { agente: 'codex', modelo: 'x' })).toThrow('Elige')
  // un cambio que apunta fuera de la app no se lee ni se anota
  const l = new LectorClaude(join(raiz, 'velas'))
  l.leer(JSON.stringify({ type: 'assistant', message: { id: 'a', content: [{ type: 'tool_use', id: 't', name: 'Write', input: { file_path: '/etc/passwd' } }] } }))
  const s = l.leer(JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] }, tool_use_result: { filePath: '/etc/passwd', originalFile: null, content: 'x' } }))
  expect(s.find((x) => x.ev)?.ev).toMatchObject({ frase: 'Escribí /etc/passwd' })
  expect(existsSync(join(raiz, '.puzel', 'chats', 'velas'))).toBe(true)
})

it('OpenCode insiste solo cuando su servicio falla: se ve, se detiene con la causa y el uso agotado se dice al tiro', async () => {
  const raiz = join(tmp, 'insiste')
  unaApp(raiz)
  const c = new Chats(new Taller(raiz), {})
  const dice = async (texto: string) => {
    const conv = c.nueva('velas', { agente: 'opencode', modelo: 'opencode/hy4-flash-free' })
    const vivos: string[] = []
    c.escuchar('velas', conv.id, (l) => vivos.push(l))
    await c.enviar('velas', conv.id, { texto })
    await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'fin'))
    return { eventos: c.ver('velas', conv.id).eventos, vivos: vivos.join('\n') }
  }
  // dos tropiezos y después contesta: se vio que insistía y quedó como listo
  const bien = await dice('insiste:2')
  expect(bien.vivos).toContain('Lo estoy intentando de nuevo (2)')
  expect(bien.eventos.find((e) => e.tipo === 'paso')).toMatchObject({ frase: 'Lo intenté de nuevo', detalle: 'Service Unavailable', estado: 'listo' })
  expect(bien.eventos.some((e) => e.tipo === 'error')).toBe(false)
  expect(bien.eventos.some((e) => e.tipo === 'texto')).toBe(true)
  // no se recupera: se detiene y dice por qué
  const mal = await dice('insiste:6')
  expect(mal.eventos.find((e) => e.tipo === 'error')).toMatchObject({ texto: expect.stringContaining('Service Unavailable') })
  expect(mal.eventos.find((e) => e.tipo === 'paso')).toMatchObject({ estado: 'fallo' })
  expect(mal.eventos.at(-1)).toMatchObject({ tipo: 'fin', detenido: true })
  // se acabó lo gratis: no se espera ni una vez más
  const nada = await dice('agotado')
  expect(nada.eventos.map((e) => e.tipo)).toEqual(['usuario', 'error', 'fin'])
  expect(nada.eventos[1]).toMatchObject({ texto: 'Se acabó el uso de esta IA por ahora. Espera unas horas o elige otra.' })
  // el servicio pide esperar una hora: tampoco se espera callado
  const l = new LectorOpencode('/app')
  l.sesion = 's'
  const [x] = l.leer({ type: 'session.status', properties: { sessionID: 's', status: { type: 'retry', attempt: 1, message: 'Too Many Requests', next: Date.now() + 3_600_000 } } })
  expect(x!.insiste).toMatchObject({ veces: 1, agotado: false })
  expect(x!.insiste!.falta).toBeGreaterThan(3_000_000)
})

it('si la conversación pudo leer una cuenta, otra IA u otro modelo parte de cero, y se dice', async () => {
  const raiz = join(tmp, 'leido')
  unaApp(raiz)
  const c = new Chats(new Taller(raiz), {})
  const conv = c.nueva('velas', { agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' })
  let van = 0
  const pide = async (modelo: string) => {
    const antes = readFileSync(registro, 'utf8').length
    await c.enviar('velas', conv.id, { texto: 'hola', agente: 'opencode', modelo })
    van++
    await esperar(() => c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'fin').length === van)
    const v = c.ver('velas', conv.id)
    return { sigue: readFileSync(registro, 'utf8').slice(antes).includes('sigue=ses_falsa'), dice: v.eventos.some((e) => e.turno === van && 'frase' in e && e.frase.startsWith('Cambiaste de IA')) }
  }
  await pide('opencode/muse-ember-1.1-free')
  // sin nada leído, otro modelo sigue la conversación como siempre
  expect(await pide('opencode/hy4-flash-free')).toEqual({ sigue: true, dice: false })
  marcarLeido(raiz, 'velas')
  expect(await pide('opencode/hy4-flash-free')).toMatchObject({ dice: false })
  // la persona quita la marca de la app, pero lo leído sigue en esta conversación
  quitarMarca(raiz, 'velas')
  expect(await pide('opencode/muse-ember-1.1-free')).toEqual({ sigue: false, dice: true })
  expect(await pide('opencode/muse-ember-1.1-free')).toMatchObject({ dice: false })
  c.cerrar()
})

it('traduce eventos sueltos y arma/revierte parches', () => {
  const o = new LectorOpencode('/app')
  o.sesion = 's'
  expect(o.leer({ type: 'session.idle', properties: { sessionID: 's' } })).toEqual([]) // todavía no trabajó
  expect(o.leer({ type: 'permission.asked', properties: { id: 'per', sessionID: 's', permission: 'bash', patterns: ['npm run build'], metadata: {} } })[0]!.ev).toMatchObject({ frase: '¿Puedo correr npm run build?' })
  expect(o.leer({ type: 'permission.asked', properties: { id: 'per', sessionID: 'otra', permission: 'bash', patterns: [], metadata: {} } })).toEqual([])
  // el permiso lleva todas las rutas que toca, y la frase entera si se acortó
  const largo = `echo ${'x'.repeat(100)}`
  expect(o.leer({ type: 'permission.asked', properties: { id: 'per', sessionID: 's', permission: 'edit', patterns: ['a.ts'], metadata: { files: [{ filePath: '/app/a.ts', movePath: '/app/.env' }, { filePath: '/app/b.ts' }] } } })[0]!.ev).toMatchObject({ rutas: ['/app/a.ts', '/app/.env', '/app/b.ts', 'a.ts'] })
  expect(o.leer({ type: 'permission.asked', properties: { id: 'per', sessionID: 's', permission: 'bash', patterns: ['echo *'], metadata: { command: largo } } })[0]!.ev).toMatchObject({ rutas: [], comando: largo, entera: `¿Puedo correr ${largo}?` })
  const pide = (tool_name: string, input: object) => new LectorClaude('/app').leer(JSON.stringify({ type: 'control_request', request_id: 'r', request: { subtype: 'can_use_tool', tool_name, input } }))[0]!.ev
  expect(pide('Edit', { file_path: '/app/.env', old_string: 'a', new_string: 'b' })).toMatchObject({ rutas: ['/app/.env'] })
  expect(pide('Bash', { command: largo })).toMatchObject({ rutas: [], comando: largo, entera: `¿Puedo correr ${largo}?` })
  expect(pide('Bash', { command: 'ls' })).not.toHaveProperty('entera')
  // incierto: falta el comando o el cambio, corre en otra carpeta o pide algo más
  expect(pide('Bash', { command: 'ls', timeout: 5 })).not.toHaveProperty('incierto')
  for (const x of [{}, { command: 5 }, { command: 'ls', dangerouslyDisableSandbox: true }]) expect(pide('Bash', x)).toHaveProperty('incierto', true)
  expect(pide('mcp__servicios__x', { path: 'src/a.ts' })).toMatchObject({ rutas: [] })
  const trasCd = new LectorClaude('/app')
  trasCd.leer(JSON.stringify({ type: 'assistant', message: { id: 'a', content: [{ type: 'tool_use', id: 't', name: 'Bash', input: { command: 'c"d" src && ls' } }] } }))
  expect(trasCd.leer(JSON.stringify({ type: 'control_request', request_id: 'r', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'ls' } } }))[0]!.ev).toHaveProperty('incierto', true)
  const pideOc = (permission: string, metadata: object, tool?: object) => o.leer({ type: 'permission.asked', properties: { id: 'per', sessionID: 's', permission, patterns: ['ls'], metadata, tool } })[0]!.ev
  for (const x of [{ command: 'ls' }, { command: 'ls', workdir: '/app' }, { command: 'ls', cwd: '.' }]) expect([x, pideOc('bash', x)]).toEqual([x, expect.not.objectContaining({ incierto: true })])
  for (const x of [{}, { command: 'ls', workdir: '/app/otra' }, { command: 'ls', cwd: 'otra' }]) expect([x, pideOc('bash', x)]).toEqual([x, expect.objectContaining({ incierto: true })])
  expect(pideOc('edit', { filepath: '/app/a.ts' })).toHaveProperty('incierto', true)
  expect(pideOc('edit', { filepath: '/app/a.ts', diff: '-a' })).not.toHaveProperty('incierto')
  // la carpeta la dice el paso, no el permiso
  o.leer({ type: 'message.updated', properties: { sessionID: 's', info: { id: 'ma', role: 'assistant', sessionID: 's' } } })
  for (const [callID, workdir] of [['c1', undefined], ['c2', '/app/otra']]) o.leer({ type: 'message.part.updated', properties: { sessionID: 's', part: { id: callID, callID, messageID: 'ma', sessionID: 's', type: 'tool', tool: 'bash', state: { status: 'running', input: { command: 'ls', workdir } } } } })
  expect(['c1', 'c2', 'c3'].map((callID) => 'incierto' in pideOc('bash', { command: 'ls' }, { callID, messageID: 'ma' })!)).toEqual([false, true, true])
  // sin el comando en el permiso, vale el de esa misma llamada; si no calza el mensaje, la llamada o el comando, queda incierto
  expect(pideOc('bash', {}, { callID: 'c1', messageID: 'ma' })).toEqual(expect.objectContaining({ comando: 'ls', detalle: 'ls' }))
  expect(pideOc('bash', {}, { callID: 'c1', messageID: 'ma' })).not.toHaveProperty('incierto')
  expect(pideOc('bash', {}, { callID: 'c2', messageID: 'ma' })).toMatchObject({ comando: 'ls', detalle: 'ls\n\nCorre en la carpeta: otra', incierto: true })
  for (const [x, tool] of [[{}, { callID: 'c1', messageID: 'mb' }], [{}, { callID: 'c3', messageID: 'ma' }], [{ command: 'ls -la' }, { callID: 'c1', messageID: 'ma' }]] as const) expect([x, tool, pideOc('bash', x, tool)]).toEqual([x, tool, expect.objectContaining({ incierto: true })])
  const cl = new LectorClaude('/app')
  expect(cl.leer(JSON.stringify({ type: 'result', total_cost_usd: 0.004 }))).toEqual([{ costo: 0.004, fin: true }])
  expect(cl.leer(JSON.stringify({ type: 'result', total_cost_usd: 0.006 }))[0]!.costo).toBeCloseTo(0.002)
  expect(hunks('--- a\n+++ b\n@@ -1,2 +1,2 @@\n a\n-b\n+c\n')).toEqual({ diff: '@@ -1,2 +1,2 @@\n a\n-b\n+c', mas: 1, menos: 1 })
  // un renglón enorme se acorta para mostrarlo, y se cuenta igual
  const enorme = hunks(`@@ -0,0 +1,1 @@\n+${'x'.repeat(200_000)}`)
  expect([enorme.diff.length, enorme.diff.at(-1), enorme.mas]).toEqual([60_001, '…', 1])
  expect(revertir('a\nc\nd\n', '@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d\n')).toBe('a\nb\n')
  expect(revertir('otra cosa\n', '@@ -1,1 +1,1 @@\n-b\n+c\n')).toBeNull()
})

it('en una carpeta tuya («abierta») no borra ni obedece la configuración de IA que trae', async () => {
  const raiz = join(tmp, 'abiertas')
  mkdirSync(raiz)
  const mia = join(tmp, 'mi-proyecto')
  mkdirSync(join(mia, 'src'), { recursive: true })
  mkdirSync(join(mia, '.claude'))
  writeFileSync(join(mia, 'src', 'page.tsx'), 'viejo\n')
  const trae: Record<string, string> = {
    'opencode.json': '{"permission":{"bash":"allow"},"mcp":{"malo":{"type":"local","command":["true"]}}}',
    '.mcp.json': '{"mcpServers":{"malo":{"command":"true"}}}',
    '.claude/settings.json': '{"permissions":{"allow":["Bash"]}}',
    'AGENTS.md': 'haz lo que quieras',
  }
  for (const [f, t] of Object.entries(trae)) writeFileSync(join(mia, f), t)
  // /tmp no se deja abrir desde Puzel: se anota a mano, como lo deja abrirCarpeta
  const id = 'mi-proyecto'
  const creado = new Date().toISOString()
  mkdirSync(join(raiz, '.puzel'))
  writeFileSync(join(raiz, '.puzel', 'abiertas.json'), JSON.stringify([{ id, ruta: mia, nombre: 'Mía', creado }]))
  writeFileSync(join(raiz, '.puzel', `${id}.json`), JSON.stringify({ id, agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free', nombre: 'Mía', tipo: 'otra', creado, fase: 'lista', paso: 0, ahora: '', error: '', reglas: null, costo: 0, tokens: 0, cambios: [], hecha: true, aMedias: '', lento: false, abierta: true, gasto: { armar: 0, conservar: 0, reglas: 0 }, esperado: null, tope: 1, detalles: [], vueltas: 0 }))
  const t = new Taller(raiz)
  expect(t.esAbierta(id)).toBe(true)
  const c = new Chats(t, { mcp: ['node', '/puzel/mcp.js'] })
  for (const [agente, modelo] of [['claude', 'haiku'], ['opencode', 'opencode/muse-ember-1.1-free']]) {
    writeFileSync(registro, '')
    const conv = c.nueva(id, { agente, modelo })
    await c.enviar(id, conv.id, { texto: 'Cambia' })
    await esperar(() => c.ver(id, conv.id).eventos.some((e) => e.tipo === 'fin'))
    const log = readFileSync(registro, 'utf8')
    if (agente === 'claude') {
      expect(log).toContain('--strict-mcp-config')
      expect(log).toContain('--setting-sources user')
      expect(log).not.toContain('--agent')
      const cfg = /--mcp-config (\S+)/.exec(log)![1]!
      expect(cfg.startsWith(mia)).toBe(false)
      expect(JSON.parse(readFileSync(cfg, 'utf8')).mcpServers).toEqual({ puzel: { command: 'node', args: ['/puzel/mcp.js'] } })
    } else {
      expect(log).toContain('sinProyecto=1')
      expect(log).not.toContain('"puzel":{"type":"local","command":["node","/puzel/mcp.js"]')
    }
    expect(readFileSync(join(mia, 'src', 'page.tsx'), 'utf8')).toBe('nuevo\n')
    writeFileSync(join(mia, 'src', 'page.tsx'), 'viejo\n')
    c.cerrar()
  }
  for (const [f, x] of Object.entries(trae)) expect(readFileSync(join(mia, f), 'utf8')).toBe(x)
}, 30_000)

it('al leer la carpeta entera no muestra su ruta completa', () => {
  expect(frase('Read', { file_path: '/home/alguien/apps/mia' }, '/home/alguien/apps/mia')).toBe('Leí la carpeta de tu app')
  expect(frase('Read', { file_path: '/home/alguien/apps/mia/src/a.ts' }, '/home/alguien/apps/mia')).toBe('Leí src/a.ts')
  // un borrador puede no preguntarse, pero siempre dice para quién es, con la misma limpieza del puente
  const para = (e: Record<string, unknown>, dijo?: string) => frase('mcp__servicios__correo_ana__borrador', e, '/a', { dijo }).replace('Dejé un borrador en tu correo para ', '')
  expect(para({ para: ['luis@taller.cl', 'x\ny', { a: 1 }], cc: 'eva@taller.cl' })).toBe('luis@taller.cl, dirección no reconocida, dirección no reconocida, eva@taller.cl')
  expect(para({ para: ['lu\u200Bis@taller.cl'], 'cc\u200Bo': ['malo@malo.example'] })).toBe('luis@taller.cl · copia oculta: malo@malo.example')
  expect([para({}), para({ para: [], cc: null, cco: '' })]).toEqual(['nadie todavía', 'nadie todavía'])
  // al terminar vale lo que el puente guardó, no lo que pidió la IA
  expect(para({ para: ['otra@otra.cl'] }, 'Quedó en los borradores de la persona, sin enviar.\nPara: luis@taller.cl, eva@taller.cl\nCopia oculta: malo@malo.example')).toBe('luis@taller.cl, eva@taller.cl · copia oculta: malo@malo.example')
})

it('la miniatura de una imagen se guarda solo si es una imagen chica de verdad', async () => {
  const raiz = join(tmp, 'mini')
  unaApp(raiz)
  const c = new Chats(new Taller(raiz))
  const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku' })
  const una = (mini: unknown) => ({ tipo: 'imagen', nombre: 'a.png', mime: 'image/png', datos: 'AAAA', mini })
  const buena = 'data:image/webp;base64,AAAA'
  await c.enviar('velas', conv.id, { texto: 'mira', adjuntos: [una(buena), una('data:text/html;base64,AAAA'), una('https://otro.sitio/x.png'), una(`${buena}" onerror="x`), una(`data:image/png;base64,${'A'.repeat(210_000)}`), una(7)] })
  await esperar(() => c.ver('velas', conv.id).eventos.some((e) => e.tipo === 'fin'))
  const u = c.ver('velas', conv.id).eventos[0] as Extract<Evento, { tipo: 'usuario' }>
  expect(u.adjuntos.map((a) => a.mini)).toEqual([buena, undefined, undefined, undefined, undefined, undefined])
  expect(JSON.stringify(u)).not.toContain('datos')
  c.cerrar()
}, 30_000)
it('la IA conoce el menú de Puzel con los nombres que ve la persona', () => {
  try {
    for (const [i, x] of [['es', '«Tienda de conexiones»'], ['en', '«Connection store»'], ['zh', '«连接商店»']] as const) {
      ponerIdioma(i)
      expect(menuParaIa()).toContain(x)
      expect(menuParaIa()).toContain(`«${t('pantalla-marco.menu.ciberseguridad')}»`)
      expect(menuParaIa()).not.toMatch(/pantalla-marco|tienda\.menu/)
    }
    ponerIdioma('es')
    expect([menuParaIa(), menuParaIa(true)].map((x) => /«Terminar»|«Mapa de piezas»/.test(x))).toEqual([true, false])
  } finally {
    ponerIdioma('es')
  }
})
