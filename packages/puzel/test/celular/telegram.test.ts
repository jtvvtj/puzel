/** Escribirle a Puzel desde el celular, con un Telegram y una IA de mentira. Cada protección tiene la prueba que falla si se quita. */
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { appReservada } from '../../src/celular/reservada'
import { archivoLimpio, esEnv, leerDeUnaVez, limpiador, MARGEN, reservado, valoresEnv } from '../../src/celular/limpio'
import { partir } from '../../src/celular/mesa'
import { rutasCelular } from '../../src/celular/rutas'
import { Telegram, telegramDe } from '../../src/celular/telegram'
import { ApiTelegram } from '../../src/celular/telegram-api'
import { chatsDe } from '../../src/chat'
import { marcarLeido, quitarMarca } from '../../src/correo-leido'
import { ponerIdioma } from '../../src/idioma'
import { puenteDe } from '../../src/puente-servicios'
import { cuentasDe } from '../../src/servicios-cuentas'
import { Taller } from '../../src/taller'
import { ANA, CLAVE, INTRUSO, telegramFalso } from './telegram-falso'

const antes = process.env.PATH
const tmp = mkdtempSync(join(tmpdir(), 'puzel-celular-'))
const bin = join(tmp, 'bin')
const registro = join(tmp, 'ia.log')
beforeAll(() => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  mkdirSync(bin)
  // Claude Code de mentira. El mensaje dice qué hace: «corre:…» pide correr eso, «dice:…» solo contesta, «espera» se queda
  // pensando, y lo demás cambia «viejo» por «nuevo» en src/page.tsx. Los permisos se llaman siempre igual: p1
  writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node
const fs = require('node:fs'), rl = require('node:readline')
fs.appendFileSync(${JSON.stringify(registro)}, 'abre ' + process.argv.slice(2).join(' ') + '\\n')
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n')
let n = 0, espera = null
rl.createInterface({ input: process.stdin }).on('line', (l) => {
  const e = JSON.parse(l)
  if (e.type === 'control_request') return out({ type: 'control_response', response: { subtype: 'success', request_id: e.request_id, response: {} } })
  if (e.type === 'control_response') { const f = espera; espera = null; return f && f(e.response.response) }
  if (e.type !== 'user') return
  n++
  const t = e.message.content.map((c) => c.text || '').join('')
  fs.appendFileSync(${JSON.stringify(registro)}, 'mensaje ' + JSON.stringify(t) + '\\n')
  out({ type: 'system', subtype: 'init', session_id: 'ses-1' })
  const di = (x) => out({ type: 'assistant', message: { id: 'm' + n, content: [{ type: 'text', text: x }] } })
  const fin = () => out({ type: 'result', subtype: 'success', total_cost_usd: 0 })
  if (t.startsWith('falla:')) return out({ type: 'result', is_error: true, result: t.slice(6), total_cost_usd: 0 })
  if (t.startsWith('borra:')) fs.rmSync('.env')
  if (/^(dice|borra):/.test(t)) return (di(t.slice(t.indexOf(':') + 1)), fin())
  if (t === 'espera') return di('Pensando')
  if (t === 'borrador') {
    // con pausa, para que alcance a tocar un avance
    const input = { para: ['correo-secreto@taller.cl'], asunto: 'correo-secreto' }
    setTimeout(() => out({ type: 'assistant', message: { id: 'h' + n, content: [{ type: 'tool_use', id: 't' + n, name: 'mcp__servicios__google_ana__correo_borrador', input }] } }), 1600)
    return setTimeout(() => (out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't' + n, content: 'Quedó para correo-secreto@taller.cl' }] } }), fin()), 2000)
  }
  const corre = t.startsWith('corre:')
  const f = process.cwd() + '/src/page.tsx'
  const input = corre ? { command: t === 'corre:LARGO' ? 'echo ' + 'a '.repeat(35000) : t.slice(6) } : { file_path: f, old_string: 'viejo', new_string: 'nuevo' }
  const name = corre ? 'Bash' : 'Edit'
  di('Lo hago')
  out({ type: 'assistant', message: { id: 'h' + n, content: [{ type: 'tool_use', id: 't' + n, name, input }] } })
  espera = (r) => {
    fs.appendFileSync(${JSON.stringify(registro)}, 'permiso ' + r.behavior + '\\n')
    if (r.behavior === 'allow' && !corre) {
      const original = fs.readFileSync(f, 'utf8')
      fs.writeFileSync(f, original.replace('viejo', 'nuevo'))
      out({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't' + n, content: 'ok' }] }, tool_use_result: { filePath: f, originalFile: original, structuredPatch: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 1, lines: ['-' + original.trim(), '+' + original.trim().replace('viejo', 'nuevo')] }] } })
    }
    fin()
  }
  out({ type: 'control_request', request_id: 'p1', request: { subtype: 'can_use_tool', tool_name: name, input } })
})
`)
  chmodSync(join(bin, 'claude'), 0o755)
  process.env.PATH = `${bin}:/usr/bin:/bin`
  // node, para el programa de mentira
  symlinkSync(process.execPath, join(bin, 'node'))
})
afterAll(() => {
  process.env.PATH = antes
  delete process.env.PUZEL_SIN_ENCIERRO
  rmSync(tmp, { recursive: true, force: true })
})

const cerrar: (() => unknown)[] = []
const consola = ['log', 'error', 'warn', 'info'].map((m) => vi.spyOn(console, m as 'log').mockImplementation(() => {}))
afterEach(async () => {
  for (const f of cerrar.splice(0).reverse()) await f()
  // la clave del bot no pasa por la consola en ninguna prueba
  expect(JSON.stringify(consola.map((c) => c.mock.calls))).not.toContain(CLAVE.split(':')[1])
  ponerIdioma('es')
})

let k = 0
function unaApp(raiz: string, id = 'velas', nombre = 'Velas') {
  const d = join(raiz, id)
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(d, 'src'), { recursive: true })
  writeFileSync(join(d, 'src', 'page.tsx'), 'viejo\n')
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre, tipo: 'tienda', fase: 'lista', hecha: true, agente: 'claude', modelo: 'haiku', creado: new Date().toISOString() }))
  return d
}
const esperar = async (f: () => unknown, ms = 10_000) => {
  const fin = Date.now() + ms
  while (!f() && Date.now() < fin) await new Promise((ok) => setTimeout(ok, 15))
  expect(f(), String(f)).toBeTruthy()
}
const rato = (ms = 250) => new Promise((ok) => setTimeout(ok, ms))
type Falso = Awaited<ReturnType<typeof telegramFalso>>
async function armar(o: ConstructorParameters<typeof Telegram>[1] = {}, emparejado = true, f?: Falso) {
  const raiz = join(tmp, `r${++k}`)
  const d = unaApp(raiz)
  writeFileSync(registro, '')
  const tg = f ?? (await telegramFalso())
  if (!f) cerrar.push(tg.cerrar)
  const abrir = (x: ConstructorParameters<typeof Telegram>[1] = {}) => {
    const t = new Taller(raiz)
    const g = telegramDe(t, { base: tg.base, larga: 1, reintento: 20, latido: 50, ...o, ...x })
    cerrar.push(() => (g.parar(), chatsDe(t).cerrar()))
    return { t, g, chats: chatsDe(t) }
  }
  const a = abrir()
  if (emparejado) {
    await a.g.conectar(CLAVE)
    tg.escribe((await a.g.emparejar()).codigo!.texto)
    await esperar(() => dichos(tg).includes('quedó conectado') && conBoton(tg, 'Velas').length)
  }
  return { ...a, raiz, d, tg, abrir }
}
const dichos = (tg: Falso) => tg.st.enviados.map((e) => e.text).join('\n---\n')
/** Cuántas veces se dijo algo. Las respuestas a los botones (`contestados`) no van en fila: pueden llegar en otro orden. */
const veces = (tg: Falso, x: string) => dichos(tg).split(x).length - 1
const ia = () => readFileSync(registro, 'utf8')
const pagina = (d: string) => readFileSync(join(d, 'src', 'page.tsx'), 'utf8')
const conBoton = (tg: Falso, x: string) => tg.st.enviados.filter((e) => e.reply_markup?.inline_keyboard.flat().some((b) => b.text.includes(x)))

describe('conectar y emparejar', () => {
  it('la clave se comprueba, queda solo para tu usuario y no sale por ninguna parte', async () => {
    const { g, raiz, t, tg } = await armar({}, false)
    for (const mala of ['', 'hola', `${CLAVE}/../x`, '1:a b', `${CLAVE}\n`.repeat(2)]) await expect(g.conectar(mala)).rejects.toThrow('no parece la clave')
    expect(tg.st.pedidos).toEqual([])
    await expect(g.conectar(CLAVE.replace('AAH', 'BBB'))).rejects.toThrow('no acepta esa clave')
    tg.st.web = 'https://otro.programa/x'
    await expect(g.conectar(CLAVE)).rejects.toThrow('otro programa')
    tg.st.web = ''
    // por la ruta de verdad, como lo hace la pantalla
    const s = createServer((q, r) => void rutasCelular(t, q, r, new URL(q.url!, 'http://x').pathname))
    await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
    cerrar.push(() => (s.closeAllConnections(), s.close()))
    const url = `http://127.0.0.1:${(s.address() as AddressInfo).port}/celular`
    const pedir = async (r = '', b?: object) => (await fetch(url + r, { method: b ? 'POST' : 'GET', ...(b ? { body: JSON.stringify(b) } : {}) })).text()
    const salidas = [await pedir('/conectar', { clave: CLAVE }), await pedir(), await pedir('/emparejar', {}), await pedir('/conectar', { clave: `${CLAVE}!` }), await pedir('/nada', {})]
    tg.cerrar()
    salidas.push(await pedir('/conectar', { clave: CLAVE }))
    expect(salidas[0]).toContain('ana_puzel_bot')
    expect(salidas[5]).toContain('No pude hablar con Telegram')
    expect(salidas.join('\n')).not.toContain(CLAVE.split(':')[1])
    const c = join(raiz, '.puzel', 'celular')
    expect([statSync(join(c, 'telegram.json')).mode & 0o777, statSync(c).mode & 0o777]).toEqual([0o600, 0o700])
    for (const f of readdirSync(c)) if (f !== 'telegram.json') expect(readFileSync(join(c, f), 'utf8')).not.toContain(CLAVE.split(':')[1])
  })
  it('ningún error de la conexión lleva la clave ni la dirección', async () => {
    for (const base of ['http://127.0.0.1:1', 'no-es-direccion', 'http://[mal']) {
      const e = await new ApiTelegram(CLAVE, base).pedir('getMe').then(() => new Error('no falló'), (x: Error) => x)
      expect(`${e.message}${e.stack}${String(e.cause)}${JSON.stringify(e)}`).not.toContain(CLAVE.split(':')[1])
    }
  })
  it('con el código queda una sola cuenta; el mismo código no sirve otra vez', async () => {
    const { g, tg } = await armar({}, false)
    await g.conectar(CLAVE)
    // sin nadie emparejado y sin código, no se le pregunta nada a Telegram
    await rato(100)
    expect(tg.st.pedidos).not.toContain('getUpdates')
    const { texto } = (await g.emparejar()).codigo!
    expect(texto).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/)
    tg.escribe('/start')
    tg.escribe(`/start ${texto.toLowerCase()}`)
    await esperar(() => g.ver().persona)
    expect(g.ver()).toMatchObject({ persona: { id: ANA.id, nombre: 'Ana Rojas', usuario: 'ana_r' }, codigo: null })
    await esperar(() => tg.st.ordenes.length && tg.st.enviados.length >= 2)
    expect(tg.st.permitidos[0]).toEqual(['message', 'callback_query'])
    const van = tg.st.enviados.length
    tg.escribe(texto, {}, INTRUSO)
    await rato()
    expect([g.ver().persona?.nombre, tg.st.enviados.length]).toEqual(['Ana Rojas', van])
    await expect(g.emparejar()).rejects.toThrow('Ya hay un celular')
    await g.desemparejar()
    tg.escribe(texto)
    await g.emparejar()
    await rato()
    expect(g.ver().persona).toBeNull()
  })
  it('un código vencido no sirve', async () => {
    const { g, tg } = await armar({ vencerCodigo: 150 }, false)
    await g.conectar(CLAVE)
    const { texto } = (await g.emparejar()).codigo!
    await rato(300)
    expect(g.ver().codigo).toBeNull()
    tg.escribe(texto)
    await rato()
    expect(g.ver().persona).toBeNull()
  })
  it('tres errores y esa cuenta queda fuera; veinte entre todos y el código se quema', async () => {
    const { g, tg } = await armar({}, false)
    await g.conectar(CLAVE)
    const { texto } = (await g.emparejar()).codigo!
    for (let i = 0; i < 3; i++) tg.escribe(`AAAA-AAA${i}`)
    tg.escribe(texto)
    await esperar(() => g.ver().codigo?.fallos === 3)
    await rato(100)
    expect(g.ver().persona).toBeNull()
    for (let i = 0; i < 17; i++) tg.escribe('ZZZZZZZZ', {}, { ...INTRUSO, id: 7000 + i })
    await esperar(() => !g.ver().codigo)
    tg.escribe(texto, {}, { ...ANA, id: 5002 })
    await rato()
    expect([g.ver().persona, tg.st.enviados.length]).toEqual([null, 0])
  })
  it('el código no sirve desde un grupo, reenviado ni editado', async () => {
    const { g, tg } = await armar({}, false)
    await g.conectar(CLAVE)
    const { texto } = (await g.emparejar()).codigo!
    tg.escribe(texto, { chat: { id: -100, type: 'supergroup' } })
    tg.escribe(texto, { forward_origin: { type: 'user', sender_user: ANA, date: 1 } })
    tg.escribe(texto, { edit_date: 1 })
    tg.poner({ edited_message: tg.mensaje(texto).message })
    await rato(400)
    expect([g.ver().persona, tg.st.enviados.length]).toEqual([null, 0])
  })
})

describe('quién puede hablar', () => {
  it('ignora sin responder a otros, grupos, canales, reenvíos, editados y programas', async () => {
    const { tg } = await armar()
    const van = tg.st.enviados.length
    const T = 'dice:hola'
    tg.escribe(T, {}, INTRUSO)
    tg.escribe(T, { chat: { id: -5, type: 'group' } })
    tg.escribe(T, { chat: { id: -100, type: 'supergroup' } })
    tg.escribe(T, { chat: { id: INTRUSO.id, type: 'private' } })
    tg.escribe(T, {}, { ...ANA, is_bot: true })
    for (const x of [{ forward_origin: { type: 'hidden_user', sender_user_name: 'x', date: 1 } }, { edit_date: 5 }, { sender_chat: { id: -1, type: 'channel' } }, { via_bot: { id: 1, is_bot: true, first_name: 'b' } }, { business_connection_id: 'b' }, { guest_query_id: 'g' }, { is_from_offline: true }]) tg.escribe(T, x)
    tg.poner({ edited_message: tg.mensaje(T).message }, { channel_post: { ...tg.mensaje(T).message, chat: { id: -100, type: 'channel' } } }, { business_message: tg.mensaje(T).message }, { guest_message: tg.mensaje(T).message }, { raro: 1 }, { message: null }, { callback_query: {} })
    await esperar(() => !tg.st.cola.length || tg.st.offsets.at(-1)! > tg.st.sigue)
    await rato()
    expect([tg.st.enviados.length, ia()]).toEqual([van, ''])
    tg.escribe(T)
    await esperar(() => dichos(tg).includes('\nhola\n') && ia().includes('mensaje'))
  })
  it('lo que no es texto se dice, y no se hace nada', async () => {
    const { tg } = await armar()
    tg.escribe('', { text: undefined, photo: [{ file_id: 'x' }], caption: 'dice:hola' })
    await esperar(() => dichos(tg).includes('solo entiendo texto'))
    expect(ia()).toBe('')
  })
})

describe('conversar y dar permisos', () => {
  it('pide permiso con el detalle entero, cambia, avisa en Puzel y se puede deshacer', async () => {
    const { tg, d, g, chats } = await armar()
    tg.escribe('Cambia la portada')
    await esperar(() => conBoton(tg, 'Permitir').length)
    const p = conBoton(tg, 'Permitir')[0]!
    expect(p.text).toContain('¿Puedo cambiar src/page.tsx?')
    const cod = p.entities![0]!
    expect(cod.type).toBe('pre')
    expect(p.text.slice(cod.offset, cod.offset + cod.length)).toBe('- viejo\n+ nuevo\n\n{\n  "file_path": "‹app›/src/page.tsx"\n}')
    expect(tg.st.enviados.some((e) => 'parse_mode' in e)).toBe(false)
    expect(g.ver()).toMatchObject({ trabajando: true, pedido: { que: 'mensaje', app: 'velas', nombre: 'Velas', texto: 'Cambia la portada' } })
    expect(pagina(d)).toBe('viejo\n')
    tg.boton('Permitir')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    expect([pagina(d), tg.st.editados.find((e) => e.message_id === p.message_id)?.text.includes('Respuesta: permitido')]).toEqual(['nuevo\n', true])
    // siempre el modo que pregunta
    expect(ia()).toContain('--permission-mode default')
    const conv = chats.lista('velas').conversaciones[0]!
    expect(chats.ver('velas', conv.id).permisos).toBe('preguntar')
    tg.boton('Ver o deshacer')
    await esperar(() => conBoton(tg, 'Deshacer 1').length)
    tg.boton('Deshacer 1')
    await esperar(() => dichos(tg).includes('volvió a como estaba'))
    expect(pagina(d)).toBe('viejo\n')
    expect(g.ver().pedido?.que).toBe('deshacer')
  }, 20_000)
  it('aunque en Puzel la conversación esté en «no preguntes nada», desde el celular pregunta', async () => {
    const { tg, chats, d } = await armar()
    tg.escribe('dice:uno')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    const conv = chats.lista('velas').conversaciones[0]!.id
    await chats.enviar('velas', conv, { texto: 'dice:dos', permisos: 'todo' })
    await esperar(() => !chats.ocupado('velas'))
    expect(chats.ver('velas', conv).permisos).toBe('todo')
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    expect([chats.ver('velas', conv).permisos, pagina(d)]).toEqual(['preguntar', 'viejo\n'])
  }, 20_000)
  it('un botón sirve una vez, solo a su dueño y solo en su mensaje', async () => {
    const { tg } = await armar()
    tg.escribe('corre:npm test')
    await esperar(() => conBoton(tg, 'Permitir').length)
    const p = conBoton(tg, 'Permitir')[0]!
    tg.boton('Permitir', { en: p, de: INTRUSO })
    await rato(150)
    expect([ia().includes('permiso'), tg.st.contestados.length]).toEqual([false, 0])
    // dos toques seguidos: uno vale, el otro no
    tg.boton('Permitir', { en: p })
    tg.boton('Permitir', { en: p })
    tg.boton('No', { en: p })
    await esperar(() => tg.st.contestados.length === 3)
    expect(tg.st.contestados.map((c) => c.text ?? '').sort()).toEqual(['', 'Ese botón ya no sirve.', 'Ese botón ya no sirve.'])
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    expect(ia().match(/permiso allow/g)).toHaveLength(1)
    // el pedido siguiente se llama igual por dentro (p1): el botón viejo no lo aprueba
    tg.escribe('corre:npm run build')
    await esperar(() => conBoton(tg, 'Permitir').length === 2)
    tg.boton('Permitir', { en: p })
    tg.boton('Permitir', { en: conBoton(tg, 'Permitir')[1]!, mensaje: 1 })
    await esperar(() => tg.st.contestados.length === 5)
    expect(ia().match(/permiso allow/g)).toHaveLength(1)
  }, 20_000)
  it('los botones vencen, y con /estado se muestran de nuevo', async () => {
    const { tg } = await armar({ vencePermiso: 300 })
    tg.escribe('corre:npm test')
    await esperar(() => conBoton(tg, 'Permitir').length)
    const p = conBoton(tg, 'Permitir')[0]!
    await esperar(() => tg.st.editados.some((e) => e.message_id === p.message_id && e.text.includes('vencieron') && !e.reply_markup))
    tg.boton('Permitir', { en: p })
    await esperar(() => tg.st.contestados.length)
    expect(ia()).not.toContain('permiso')
    tg.escribe('/estado')
    await esperar(() => conBoton(tg, 'Permitir').length === 2)
    tg.boton('Permitir', { en: conBoton(tg, 'Permitir')[1] })
    await esperar(() => ia().includes('permiso allow'))
  }, 20_000)
  it('si se contesta en Puzel, los botones del celular dejan de servir', async () => {
    const { tg, chats } = await armar()
    tg.escribe('corre:npm test')
    await esperar(() => conBoton(tg, 'Permitir').length)
    chats.permiso('velas', chats.ocupado('velas')!, { permiso: 'p1', si: false })
    await esperar(() => tg.st.editados.some((e) => e.text.includes('Respuesta: no')))
    tg.boton('Permitir')
    await esperar(() => tg.st.contestados.length)
    expect(ia()).not.toContain('allow')
  }, 20_000)
  it('lo que no se ve entero no se puede aprobar desde el celular, y sí rechazar', async () => {
    const { tg } = await armar()
    const casos = ['echo ' + 'a '.repeat(2500), 'LARGO', 'echo\n'.repeat(120), 'curl https://x.cl/?q=1', 'echo TOKEN=abcdef123456', 'echo hola\u202Eadios', 'echo a\u200Bb', 'cat .env', 'cat config/credentials.yml']
    for (const [i, c] of casos.entries()) {
      const van = conBoton(tg, 'No').length
      tg.escribe(`corre:${c}`)
      await esperar(() => conBoton(tg, 'No').length === van + 1)
      const e = conBoton(tg, 'No').at(-1)!
      expect([i, e.reply_markup!.inline_keyboard.flat().map((b) => b.text), e.entities]).toEqual([i, ['No'], undefined])
      expect(e.text).not.toContain('abcdef123456')
      tg.boton('No')
      await esperar(() => veces(tg, 'Listo en Velas') >= i + 1)
    }
    expect(ia()).not.toContain('allow')
  }, 40_000)
  it('dos mensajes a la vez: se hace uno y del otro se avisa', async () => {
    const { tg } = await armar()
    tg.poner(tg.mensaje('espera'), tg.mensaje('dice:segundo'))
    await esperar(() => dichos(tg).includes('no lo guardé') && ia().includes('mensaje'))
    await rato()
    expect(ia().match(/^mensaje /gm)).toHaveLength(1)
    tg.escribe('/detener')
    await esperar(() => dichos(tg).includes('Detenido.'))
    tg.escribe('/detener')
    await esperar(() => dichos(tg).includes('No hay nada que detener'))
  }, 20_000)
  it('la pantalla y el celular a la vez: no parten dos mensajes en la misma app', async () => {
    const { chats } = await armar({}, false)
    chats.g = { antesDeMensaje: () => rato(50) }
    const [a, b] = [1, 2].map(() => chats.nueva('velas', { agente: 'claude', modelo: 'haiku' }).id)
    const r = await Promise.allSettled([chats.enviar('velas', a!, { texto: 'espera' }), chats.enviar('velas', b!, { texto: 'espera' })])
    expect(r.map((x) => x.status)).toEqual(['fulfilled', 'rejected'])
  })
})

describe('lo que sale hacia Telegram', () => {
  it('tapa las claves de los .env y lo que parece una clave, también en la respuesta de la IA', async () => {
    const { tg, d } = await armar()
    writeFileSync(join(d, '.env'), 'BASE="mi frase de paso"\nNODE_ENV=development\n')
    tg.escribe(`dice:La base es mi frase de paso, y sk-abcdefghij1234567890, en ${d}/src/page.tsx de development`)
    await esperar(() => dichos(tg).includes('La base es'))
    const x = tg.st.enviados.find((e) => e.text.includes('La base es'))!.text
    expect(x).toBe('La base es [oculto], y [oculto], en ‹app›/src/page.tsx de development')
  }, 20_000)
  it('archivos: solo si se piden, de la app, de texto y que no sean delicados', async () => {
    const { tg, d, raiz } = await armar()
    writeFileSync(join(d, '.env'), 'X=1')
    writeFileSync(join(d, 'src', 'api.ts'), 'const clave = "hola-que-tal"\nconst a = 1\n')
    writeFileSync(join(d, 'foto.bin'), Buffer.from([1, 0, 2]))
    writeFileSync(join(d, 'grande.txt'), 'x'.repeat(50_000))
    writeFileSync(join(raiz, 'fuera.txt'), 'fuera')
    symlinkSync(join(raiz, 'fuera.txt'), join(d, 'enlace.txt'))
    writeFileSync(join(d, '.env.local'), 'X=1')
    linkSync(join(d, '.env.local'), join(d, 'normal.txt'))
    tg.escribe('/archivo src/api.ts')
    await esperar(() => tg.st.archivos.length)
    expect(tg.st.archivos[0]).toMatchObject({ nombre: 'api.ts.txt', chat: String(ANA.id) })
    expect(tg.st.archivos[0]!.texto).toContain('const a = 1')
    expect(tg.st.archivos[0]!.texto).not.toContain('hola-que-tal')
    expect(['.env', 'src/../.env', './.env', 'normal.txt', 'enlace.txt', '../fuera.txt', '/etc/passwd', 'foto.bin', 'grande.txt', 'src', 'nada'].map((r) => archivoLimpio(d, r))).toEqual(['reservado', 'reservado', 'reservado', 'reservado', 'no_esta', 'no_esta', 'no_esta', 'no_es_texto', 'muy_grande', 'no_esta', 'no_esta'])
    for (const r of ['.env', '.env.ejemplo', 'a/.ENV.local', 'claves.json', 'config/credentials.yml', 'datos/app.sqlite', 'server.key', 'id_rsa', '.git/config', 'clientes.csv', 'CLAUDE.md']) expect([r, reservado(r)]).toEqual([r, true])
    for (const r of ['src/page.tsx', 'README.md', 'src/tokens.css', 'package.json']) expect([r, reservado(r)]).toEqual([r, false])
    tg.escribe('/archivo .env')
    await esperar(() => dichos(tg).includes('puede tener claves'))
    expect(tg.st.archivos).toHaveLength(1)
  })
  it('lo que se aprueba va tal cual o no va', () => {
    const l = limpiador('/x/app')
    expect(l.exacto('npm test')).toBe('npm test')
    expect(l.exacto('cat /x/app/src/a.ts')).toBe('cat ‹app›/src/a.ts')
    for (const x of ['', ' ', 'rm ‹app›', 'a\u0007b', 'mail a@b.cl', 'cat /home/ana/x']) expect(l.exacto(x)).toBeNull()
  })
  it('en un cambio mira todas las rutas y lo que nombra el contenido', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const l = limpiador(d)
    const va = (rutas: string[], detalle = '') => l.permitible({ rutas, detalle })
    // varios archivos: basta uno delicado, o uno de fuera
    for (const r of [['src/a.ts', 'config/credentials.yml'], [`${d}/src/a.ts`, `${d}/.envrc`], ['/x/otra/a.ts'], ['../a.ts'], ['src/../.npmrc'], []]) expect([r, va(r)]).toEqual([r, false])
    expect(va([`${d}/src/a.ts`, 'src/b.ts'], "+import a from '../lib/a'\n+lista.map((x) => console.log(x))\n+.titulo { color: red }")).toBe(true)
    for (const x of ["+leer('claves.json')", '+// ver config/credentials.yml', '+dotenv .env', "+leer('a.example/id_rsa')"]) expect([x, va(['src/a.ts'], x)]).toEqual([x, false])
    expect(l.permitible({ rutas: ['src/a.ts'], detalle: '', incierto: true })).toBe(false)
    // con nombre de clave, aunque el valor no lo parezca
    expect(l.exacto('const clave = "hola-que-tal"')).toBeNull()
  })
  it('tapa antes de acortar, y el comienzo de una clave que quedó cortada', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    writeFileSync(join(d, '.env'), 'BASE="perro gato  luna sol"\n')
    const l = limpiador(d)
    expect(l.texto('usa perro gato luna sol ya')).toBe('usa [oculto] ya')
    expect(l.texto('usa perro ga… y sigue')).toBe('usa [oculto]… y sigue')
    expect(l.texto('un perro… y sigue')).toBe('un [oculto]… y sigue')
    expect(l.texto('nada que ver…')).toBe('nada que ver…')
  })
  it('un texto enorme se tapa rápido, y el corte no deja a la vista media clave', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const larga = 'zq'.repeat(2500)
    writeFileSync(join(d, '.env'), `LARGA=${larga}\nBASE="perro gato luna sol mar"\n`)
    const l = limpiador(d)
    const empezo = Date.now()
    expect(l.texto('a'.repeat(3_000_000)).length).toBeLessThanOrEqual(39_000)
    expect(l.texto('a…'.repeat(1_000_000)).length).toBeLessThanOrEqual(39_000)
    // cortada antes de «…» y además en el borde: con cada largo, para que el corte caiga en cualquier parte
    for (const n of [4999, 3500, 2100, 1999, 700]) {
      const r = l.texto(`${larga.slice(0, n)}…`.repeat(60))
      expect([n, r.replaceAll('[oculto]', '').replaceAll('…', '')]).toEqual([n, ''])
    }
    expect(l.codigo('+a = 1\n'.repeat(400_000))!.length).toBeLessThanOrEqual(39_000)
    expect(Date.now() - empezo).toBeLessThan(10_000)
    // la clave cae en cada lugar alrededor de los dos cortes. Tapar las largas acorta el texto y deja el borde a la vista
    const borde = 39_000 + MARGEN + larga.length
    for (const [hasta, antes] of [[borde, `${larga} `.repeat(4)], [39_000, '']] as const)
      for (let p = hasta - 26; p <= hasta + 2; p++) {
        const x = `${antes}${'a '.repeat(hasta)}`.slice(0, p - 1) + ' perro gato luna sol mar y sigue'.padEnd(hasta, ' b')
        const r = l.texto(x)
        expect([p, /perro|gato|zq/.test(r), r.length > 25_000]).toEqual([p, false, true])
      }
    // cortada antes de «…», aunque el comienzo se repita
    expect(l.texto('perro perro gat… y perro… y nada…')).toBe('perro [oculto]… y [oculto]… y nada…')
  }, 20_000)
  it('un archivo se abre una sola vez: si lo cambian por un enlace o una tubería, no se lee ni deja esperando', () => {
    const d = realpathSync(unaApp(join(tmp, `r${++k}`)))
    writeFileSync(join(d, '.env'), 'X=1')
    symlinkSync('.env', join(d, 'enlace.txt'))
    symlinkSync('src', join(d, 'carpeta'))
    linkSync(join(d, '.env'), join(d, 'doble.txt'))
    execFileSync('mkfifo', [join(d, 'tubo.txt'), join(d, '.env.tubo')])
    const lee = (r: string, tope = 100, seguir = false) => {
      const a = leerDeUnaVez(join(d, r), tope, seguir)
      return typeof a === 'string' ? a : [a.datos.toString(), a.nombres]
    }
    // como si los cambiaran justo después de mirar la ruta
    expect(() => lee('enlace.txt')).toThrow()
    expect(lee('carpeta/page.tsx')).toBe('otro')
    expect(lee('tubo.txt')).toBe('otro')
    expect(lee('src')).toBe('carpeta')
    expect(lee('src/page.tsx', 5)).toBe('muy_grande')
    expect(lee('src/page.tsx', 6)).toEqual(['viejo\n', 1])
    expect(lee('doble.txt')).toEqual(['X=1', 2])
    expect(lee('enlace.txt', 100, true)).toEqual(['X=1', 2])
    expect(['tubo.txt', 'doble.txt'].map((r) => archivoLimpio(d, r))).toEqual(['no_esta', 'reservado'])
    // un .env que es una tubería tampoco deja esperando: queda a ciegas
    expect(valoresEnv(d).ciego).toBe(true)
  })
  it('un solo criterio dice qué es un .env: ni se manda, ni se nombra en un permiso, y sus valores se tapan', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const claves = ['.env', '.env.local', '.envrc', 'prod.env', 'prod.env.local', 'env.local', 'env.production', '.dev.vars', '.dev.vars.staging', 'PROD.ENV']
    const ejemplos = ['.env.example', 'prod.env.example', 'env.local.example', '.dev.vars.example', 'sample.env']
    const codigo = ['env.ts', 'env.d.ts', 'vite-env.d.ts', 'config.env.ts', 'app.env.d.ts', 'env.js', 'environment.json', 'enviar.local', 'env.test.ts']
    mkdirSync(join(d, 'conf'))
    for (const [i, n] of [...claves, ...ejemplos].entries()) writeFileSync(join(d, 'conf', n), `X=valor-numero-${i}-${n.length}\n`)
    for (const n of codigo) writeFileSync(join(d, 'src', n), 'export const x = "valor-de-codigo-1"\n')
    const l = limpiador(d)
    const va = (detalle: string) => l.permitible({ rutas: ['src/a.ts'], detalle })
    for (const [i, n] of claves.entries()) {
      expect([n, esEnv(n), archivoLimpio(d, `conf/${n}`), l.permitible({ rutas: [`conf/${n}`], detalle: '' }), l.permitible({ comando: `ls conf/${n}`, detalle: '' })]).toEqual([n, true, 'reservado', false, false])
      for (const x of [`+env_file: ${n}`, `+leer('${n}')`, `+cp conf/${n} x`, `-${n}`]) expect([x, va(x)]).toEqual([x, false])
      expect([n, l.texto(`es valor-numero-${i}-${n.length}`)]).toEqual([n, 'es [oculto]'])
    }
    // los de ejemplo no se leen (sus valores no son claves) y se pueden nombrar, pero tampoco se mandan
    for (const [i, n] of ejemplos.entries()) expect([n, archivoLimpio(d, `conf/${n}`), va(`+cp ${n} x`), va(`+leer('conf/${n}')`), l.texto(`es valor-numero-${i + claves.length}-${n.length}`)]).toEqual([n, 'reservado', true, true, `es valor-numero-${i + claves.length}-${n.length}`])
    for (const n of codigo) expect([n, esEnv(n), typeof archivoLimpio(d, `src/${n}`), l.permitible({ rutas: [`src/${n}`], detalle: '' }), va(`+import x from './${n}'`)]).toEqual([n, false, 'object', true, true])
    for (const x of ['+const a = process.env.PORT', '+if (!process.env.X_Y) {}', '+import.meta.env.VITE_URL', "+  'process.env.NODE_ENV': 1", '+c.env.DB.prepare(x)', '+Deno.env.get(x)']) expect([x, va(x)]).toEqual([x, true])
  })
  it('un comando largo con una clave: ni en el permiso ni en el avance sale un pedazo', async () => {
    const { tg, d } = await armar()
    writeFileSync(join(d, '.env'), 'BASE=perroGatoLunaSolMar\n')
    // la frase de la pantalla corta en la letra 80: a mitad de la clave
    tg.escribe(`corre:echo ${'a'.repeat(66)} perroGatoLunaSolMar`)
    await esperar(() => conBoton(tg, 'No').length)
    const e = conBoton(tg, 'No')[0]!
    expect(e.reply_markup!.inline_keyboard.flat().map((b) => b.text)).toEqual(['No'])
    expect(e.text).toContain('La IA quiere hacer algo en tu app.')
    expect(e.text).not.toMatch(/echo|perro/)
    tg.st.adelanto = 60_000 // para que toque un avance
    await rato(1200)
    tg.escribe('/estado')
    await esperar(() => dichos(tg).includes('trabajando'))
    expect(JSON.stringify([tg.st.enviados, tg.st.editados])).not.toContain('perro')
    expect(dichos(tg)).toContain('[oculto]')
  }, 20_000)
  it('la clave que la frase de la pantalla corta a la mitad se tapa entera, aunque no esté en un .env', async () => {
    const { tg } = await armar()
    tg.escribe(`corre:echo ${'a '.repeat(34)}sk-abcdefghij1234567890`)
    await esperar(() => conBoton(tg, 'No').length)
    tg.escribe('/estado')
    await esperar(() => /trabajando\n.*echo/.test(dichos(tg)))
    expect(dichos(tg)).toContain('[oculto]')
    expect(JSON.stringify([tg.st.enviados, tg.st.editados])).not.toContain('sk-')
  }, 20_000)
  it('una carpeta o un .env que falla no corta el recorrido, y a ciegas no salen código, archivos ni detalles', async () => {
    const { tg, d } = await armar()
    // «a» no se puede abrir y viene antes que «z»; el .env de arriba se lee antes de bajar
    for (const c of ['a', 'z', 'z/y/x']) mkdirSync(join(d, c), { recursive: true })
    writeFileSync(join(d, '.env'), 'UNO=valor-uno-1 # nota\nDOS="linea-dos-a\nlinea-dos-b"\n')
    writeFileSync(join(d, 'z', 'y', 'x', '.env.local'), 'TRES=valor-tres-3\n')
    symlinkSync('/no/existe', join(d, 'z', '.env'))
    chmodSync(join(d, 'a'), 0)
    try {
      const v = valoresEnv(d)
      expect([v.ciego, ['valor-uno-1', 'linea-dos-a', 'linea-dos-b', 'valor-tres-3'].filter((x) => !v.claves.has(x))]).toEqual([true, []])
    } finally {
      chmodSync(join(d, 'a'), 0o755)
    }
    expect(valoresEnv(d).ciego).toBe(false)
    writeFileSync(join(d, 'a', '.env'), 'X=secreto-que-no-se-ve')
    chmodSync(join(d, 'a', '.env'), 0)
    const v = valoresEnv(d)
    expect([v.ciego, v.claves.has('valor-tres-3')]).toEqual([true, true])
    expect(archivoLimpio(d, 'src/page.tsx')).toBe('ciego')
    const l = limpiador(d)
    expect([l.codigo('a'), l.exacto('npm test'), l.texto('mira secreto-que-no-se-ve ya')]).toEqual([null, null, '[…]'])
    tg.escribe('corre:npm test')
    await esperar(() => conBoton(tg, 'No').length)
    const e = conBoton(tg, 'No')[0]!
    expect([e.reply_markup!.inline_keyboard.flat().length, e.text.includes('npm'), e.text.includes('No pude revisar todos los .env')]).toEqual([1, false, true])
    tg.boton('No')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    // ni lo que diga la IA, ni sus errores, ni los nombres de archivos: un aviso fijo
    tg.escribe('dice:la base es secreto-que-no-se-ve')
    await esperar(() => veces(tg, 'no te muestro nada de ella') >= 2)
    tg.escribe('falla:secreto-que-no-se-ve')
    await esperar(() => dichos(tg).includes('La IA no pudo terminar'))
    expect(JSON.stringify([tg.st.enviados, tg.st.editados])).not.toMatch(/secreto-que|Lo hago/)
  }, 20_000)
  it('una clave vacía no se come la de abajo, ni unas comillas sin cerrar', () => {
    const de = (x: string) => {
      const d = unaApp(join(tmp, `r${++k}`))
      writeFileSync(join(d, '.env'), x)
      return limpiador(d).texto('es perroGatoLuna')
    }
    for (const x of ['VACIA=\nBASE=perroGatoLuna', 'VACIA=\r\nBASE=perroGatoLuna\r\n', 'VACIA= \n\nBASE = perroGatoLuna', 'ROTA="abc\nBASE=perroGatoLuna\nOTRA="x"\n', '\uFEFFBASE=perroGatoLuna', "export BASE='perroGatoLuna' # nota", 'BASE=una-parte-1\\nperroGatoLuna\\notra-parte', 'BASE=una-parte-1\\r\\nperroGatoLuna\\r\\n', 'BASE="una-parte-1\\r\\nperroGatoLuna"']) expect([x, de(x)]).toEqual([x, 'es [oculto]'])
  })
  it('una letra invisible o un salto raro no esconden una clave, tampoco en el código', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    writeFileSync(join(d, '.env'), `BASE=file:${d}/mis datos.x\n`)
    const l = limpiador(d)
    for (const x of ['cla\u200Bve = "hola-que-tal"', 'clave\u2060 = "hola-que-tal"', 'const a = 1\rclave = "hola-que-tal"']) expect([x, l.codigo(x)!.includes('hola-que-tal')]).toEqual([x, false])
    expect(l.texto(`abre file:${d}/mis datos.x ya`)).toBe('abre [oculto] ya')
  })
  it('busca los .env también en carpetas ocultas y armadas, a cualquier profundidad; lo que no alcanza a mirar deja a ciegas', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const donde = ['.vercel', 'build', 'dist/server', 'vendor/x', 'a/b/c/d/e/f/g/h/i/j']
    for (const [i, c] of donde.entries()) (mkdirSync(join(d, c), { recursive: true }), writeFileSync(join(d, c, '.env.local'), `X=valor-numero-${i}\n`))
    for (const c of ['node_modules/x', '.git/x']) (mkdirSync(join(d, c), { recursive: true }), writeFileSync(join(d, c, '.env'), 'X=valor-de-afuera\n'))
    const v = valoresEnv(d)
    expect([v.ciego, [...v.claves].sort()]).toEqual([false, donde.map((_, i) => `valor-numero-${i}`)])
    expect(valoresEnv(d, new Set(), 5).ciego).toBe(true)
    // una app con miles de carpetas no queda a ciegas
    for (let i = 0; i < 3000; i++) mkdirSync(join(d, 'fotos', String(i)), { recursive: true })
    expect(valoresEnv(d).ciego).toBe(false)
  })
  it('sigue los enlaces a carpetas dentro de la app, sin dar vueltas; hacia afuera queda a ciegas', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const enlace = (a: string, n: string) => symlinkSync(a, join(d, n))
    // adentro de node_modules no se busca, pero un enlace que lleva ahí sí se sigue
    mkdirSync(join(d, 'node_modules', 'mio'), { recursive: true })
    writeFileSync(join(d, 'node_modules', 'mio', '.env'), 'X=valor-por-enlace\n')
    enlace('node_modules/mio', 'atajo')
    enlace('.', 'vuelta')
    enlace('../src', 'src/otra-vuelta')
    enlace('/no/existe', 'roto')
    enlace('src/page.tsx', 'a-un-archivo.tsx')
    const v = valoresEnv(d)
    expect([v.ciego, [...v.claves]]).toEqual([false, ['valor-por-enlace']])
    const fuera = mkdtempSync(join(tmp, 'fuera-'))
    enlace(fuera, 'afuera')
    expect(valoresEnv(d).ciego).toBe(true)
    rmSync(join(d, 'afuera'))
    expect(valoresEnv(d).ciego).toBe(false)
    // se apunta a sí mismo: no se puede seguir
    enlace('nudo', 'nudo')
    expect(valoresEnv(d).ciego).toBe(true)
  })
  it('desde el celular solo se permiten comandos de la lista; lo demás, solo en Puzel', async () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const l = limpiador(d)
    const va = (comando: string, x: object = {}) => l.permitible({ detalle: comando, comando, ...x })
    for (const c of ['npm test', 'npm run build', 'pnpm run lint', 'yarn run typecheck', 'npx tsc --noEmit', 'git status', 'git status -sb', 'git diff', 'git diff --stat src/page.tsx', 'git log --oneline -20', 'ls', 'ls .', 'ls -la src', `ls ${d}/src`]) expect([c, va(c)]).toEqual([c, true])
    const no = [
      // otros programas, otras palabras y otras opciones
      '', ' ', 'rm -rf src', 'cat src/page.tsx', 'npm install x', 'npm run deploy', 'npm run build extra', 'npm run build:prod', 'npm testx', 'npm test --prefix otra', 'npx tsc', 'npx tscx --noEmit', 'npx tsc --noEmit -p otra', 'gitx status', 'git push', 'git commit -m listo', 'git status --work-tree=x', 'git -C otra status', 'git diff --output=x', 'git diff --outpu x', 'git diff --no-index a b', 'git diff --ext-diff', 'git log --output=x', 'git log main', 'ls -R', 'ls --all', 'lsx', './ls', 'X=1 npm test',
      // más de un comando simple
      'cd src && ls', 'ls;ls', 'ls | sh', 'ls &', 'ls\nrm x', 'npm test\n', 'ls \\\nrm', 'npm  test', ' ls', 'ls\tsrc', 'ls > x', 'ls < x', 'ls >x', '(ls)', '{ ls; }', '!ls',
      // comillas, barras, comodines, variables y sustituciones
      'l"s"', "ls 'src'", 'l\\s', 'ls *', 'ls s?c', 'ls [s]rc', 'ls {src,x}', 'ls ~', 'ls $X', 'ls $(cat x)', 'ls `cat x`', 'ls #x', 'ls HEAD:x', 'ls sr\u0441',
      // rutas reservadas o de fuera
      'ls datos', 'ls .git', 'ls .vercel', 'ls node_modules', 'ls secrets', 'ls ..', 'ls src/../..', 'ls /etc', 'git diff .env', 'git diff src/server.key',
    ]
    for (const c of no) expect([c, va(c)]).toEqual([c, false])
    expect(va(`ls ${'a'.repeat(600)}`)).toBe(false)
    expect(va('npm test', { incierto: true })).toBe(false)
    const { tg } = await armar()
    tg.escribe('corre:rm -rf src')
    await esperar(() => conBoton(tg, 'No').length)
    expect(conBoton(tg, 'Permitir')).toHaveLength(0)
  }, 20_000)
  it('un enlace o un segundo nombre de un archivo delicado también es delicado', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    writeFileSync(join(d, '.env'), 'X=1')
    symlinkSync('.env', join(d, 'src', 'normal.ts'))
    symlinkSync('src', join(d, 'fuente'))
    linkSync(join(d, '.env'), join(d, 'src', 'doble.ts'))
    const l = limpiador(d)
    for (const r of ['src/normal.ts', `${d}/src/normal.ts`, 'fuente/page.tsx', 'fuente/nuevo.ts', 'src/doble.ts']) expect([r, l.permitible({ rutas: [r], detalle: '' }), l.permitible({ comando: `ls ${r}`, detalle: '' })]).toEqual([r, false, false])
    for (const r of ['src/page.tsx', 'src/nuevo/otro.ts']) expect([r, l.permitible({ rutas: [r], detalle: '' }), l.permitible({ comando: `ls ${r}`, detalle: '' })]).toEqual([r, true, true])
    expect(limpiador('/no/existe').permitible({ rutas: ['a.ts'], detalle: '' })).toBe(false)
  })
  it('una clave vista sigue tapada después del turno, aunque la IA haya borrado el .env', async () => {
    const { tg, d } = await armar()
    writeFileSync(join(d, '.env'), 'BASE=perroGatoLuna\n')
    writeFileSync(join(d, 'src', 'page.tsx'), 'viejo perroGatoLuna\n')
    tg.escribe('dice:primero')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    rmSync(join(d, '.env'))
    // el archivo, otro mensaje, su permiso, y el cambio
    tg.escribe('/archivo src/page.tsx')
    await esperar(() => tg.st.archivos.length)
    expect(tg.st.archivos[0]!.texto).toBe('viejo [oculto]\n')
    tg.escribe('dice:la base es perroGatoLuna')
    await esperar(() => dichos(tg).includes('la base es [oculto]'))
    tg.escribe('corre:echo perroGatoLuna')
    await esperar(() => conBoton(tg, 'No').length)
    tg.escribe('/estado')
    // el estado sale primero, y después el permiso con botones nuevos: los de antes ya no sirven
    await esperar(() => /trabajando\n.*echo \[oculto\]/.test(dichos(tg)) && conBoton(tg, 'No').length === 2)
    tg.boton('No')
    await esperar(() => veces(tg, 'Listo en Velas') >= 3)
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    tg.boton('Permitir')
    await esperar(() => conBoton(tg, 'Ver o deshacer').length)
    tg.boton('Ver o deshacer')
    await esperar(() => conBoton(tg, 'Ver 1').length)
    tg.boton('Ver 1')
    await esperar(() => dichos(tg).includes('+nuevo [oculto]'))
    expect(JSON.stringify([tg.st.enviados, tg.st.editados])).not.toContain('perroGatoLuna')
  }, 20_000)
  it('si la IA borra el .env en su primer turno, lo que decía igual se tapa', async () => {
    const { tg, d } = await armar()
    writeFileSync(join(d, '.env'), 'BASE=perroGatoLuna\n')
    tg.escribe('borra:era perroGatoLuna')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    expect([existsSync(join(d, '.env')), dichos(tg).includes('era [oculto]'), dichos(tg).includes('perroGato')]).toEqual([false, true, false])
  }, 20_000)
  it('un .env que la IA crea y borra en el mismo turno también se tapa', () => {
    const d = unaApp(join(tmp, `r${++k}`))
    const vistos = new Set<string>()
    writeFileSync(join(d, '.env'), 'BASE=perroGatoLuna\n')
    limpiador(d, vistos)
    rmSync(join(d, '.env'))
    expect(limpiador(d, vistos).texto('es perroGatoLuna')).toBe('es [oculto]')
  })
  it('parte lo largo sin cortar letras', () => {
    const x = `${'palabra '.repeat(100)}\n${'😀'.repeat(200)}`
    const r = partir(x, 101)
    expect(r.every((p) => p.length <= 101 && !/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/.test(p))).toBe(true)
    expect(r.join('').replace(/\s/g, '')).toBe(x.replace(/\s/g, ''))
  })
})

describe('apps con tu correo, tu Google, tu Notion o una IA de tu computador', () => {
  /** Nada de esto puede salir hacia Telegram. */
  const nada = (tg: Falso) => expect(JSON.stringify([tg.st.enviados, tg.st.editados, tg.st.archivos])).not.toMatch(/correo-secreto|page\.tsx|viejo|Lo hago/)
  const chatDe = (raiz: string, x: object) => {
    mkdirSync(join(raiz, '.puzel', 'chats', 'velas'), { recursive: true })
    writeFileSync(join(raiz, '.puzel', 'chats', 'velas', 'c111111111111.json'), JSON.stringify({ id: 'c111111111111', titulo: 'x', agente: 'claude', modelo: 'haiku', permisos: 'preguntar', creado: '2026-01-01', cambiado: '2026-01-01', sesion: '', costo: 0, turno: 0, n: 0, eventos: [], ...x }))
  }
  it('marcada porque la IA leyó el correo: se le pide igual, con su cuidado, y de vuelta van solo avisos', async () => {
    const { tg, raiz, chats, d } = await armar()
    marcarLeido(raiz, 'velas')
    tg.escribe('dice:correo-secreto')
    await esperar(() => dichos(tg).includes('la IA terminó'))
    // el mismo motor: el programa se abrió sabiendo que esta app leyó el correo
    expect((chats as unknown as { vivos: Map<string, { correo: string }> }).vivos.get('velas')!.correo).toBe('leido')
    tg.escribe('Cambia correo-secreto')
    await esperar(() => dichos(tg).includes('espera una respuesta tuya'))
    expect([conBoton(tg, 'Permitir').length, conBoton(tg, 'No').length]).toEqual([0, 0])
    tg.escribe('/estado')
    await esperar(() => dichos(tg).includes('Velas: trabajando\nesta app puede usar tu correo'))
    chats.permiso('velas', chats.ocupado('velas')!, { permiso: 'p1', si: true })
    await esperar(() => veces(tg, 'la IA terminó') >= 2)
    expect(pagina(d)).toBe('nuevo\n')
    const van = tg.st.enviados.length
    tg.escribe('/cambios')
    tg.escribe('/archivo src/page.tsx')
    tg.escribe('/estado')
    await esperar(() => tg.st.enviados.length === van + 3)
    expect(tg.st.enviados.slice(van).every((e) => e.text.includes('míralo en Puzel') && !e.reply_markup)).toBe(true)
    nada(tg)
    // sin la marca, la conversación que lo leyó sigue sin mostrarse: hay que empezar otra
    quitarMarca(raiz, 'velas')
    tg.escribe('dice:correo-secreto')
    await esperar(() => veces(tg, 'la IA terminó') >= 3)
    nada(tg)
    tg.escribe('/nueva')
    tg.escribe('dice:ya se ve')
    await esperar(() => dichos(tg).includes('\nya se ve\n'))
  }, 30_000)
  it('si se marca con un botón a la vista, ese botón ya no permite, y al quitar la marca el mensaje sigue reservado', async () => {
    const { tg, raiz, chats, d } = await armar()
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    marcarLeido(raiz, 'velas')
    tg.boton('Permitir')
    await esperar(() => dichos(tg).includes('espera una respuesta tuya'))
    expect([ia().includes('allow'), pagina(d)]).toEqual([false, 'viejo\n'])
    quitarMarca(raiz, 'velas')
    const van = tg.st.enviados.length
    chats.permiso('velas', chats.ocupado('velas')!, { permiso: 'p1', si: true })
    await esperar(() => dichos(tg).includes('la IA terminó'))
    expect(tg.st.enviados).toHaveLength(van + 1)
  }, 20_000)
  it('los botones de cambios de antes tampoco muestran ni deshacen', async () => {
    const { tg, raiz, d } = await armar()
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    tg.boton('Permitir')
    await esperar(() => conBoton(tg, 'Ver o deshacer').length)
    for (const _ of [1, 2]) tg.escribe('/cambios')
    await esperar(() => conBoton(tg, 'Deshacer 1').length === 2)
    const [a, b] = conBoton(tg, 'Deshacer 1')
    marcarLeido(raiz, 'velas')
    const van = tg.st.enviados.length
    tg.boton('Ver 1', { en: a })
    tg.boton('Deshacer 1', { en: b })
    await esperar(() => tg.st.enviados.length === van + 2)
    expect([pagina(d), tg.st.enviados.slice(van).every((e) => e.text.includes('míralo en Puzel'))]).toEqual(['nuevo\n', true])
  }, 20_000)
  /** Una cuenta de Google de verdad en el archivo, elegida para la app: sin sesión que sirva, nunca se usa. */
  const conGoogle = (raiz: string) => {
    const c = join(raiz, '.puzel', 'servicios')
    mkdirSync(join(c, 'apps'), { recursive: true })
    writeFileSync(join(c, 'cuentas.json'), JSON.stringify({ cuentas: [{ id: 'g1', servicio: 'google', apodo: 'correo-secreto@gmail.com', clave: 'ana', url: '', redirect: '', creada: 'x', tokens: { access_token: 'x', token_type: 'Bearer' } }] }))
    writeFileSync(join(c, 'apps', 'velas.json'), '{"google":"g1"}')
    expect(cuentasDe(raiz).personalesDe('velas').map((x) => x.servicio)).toEqual(['google'])
  }
  it('Google cuenta igual: ni para quién quedó un borrador sale por Telegram', async () => {
    const { tg, raiz, chats } = await armar()
    conGoogle(raiz)
    tg.escribe('borrador')
    await esperar(() => dichos(tg).includes('Trabajando en Velas'))
    tg.st.adelanto = 60_000 // para que toque un avance
    await esperar(() => dichos(tg).includes('la IA terminó'))
    // en Puzel sí se dice
    const evs = JSON.stringify(chats.ver('velas', chats.lista('velas').conversaciones[0]!.id).eventos)
    expect(evs).toContain('correo-secreto@taller.cl')
    expect(tg.st.editados).toEqual([])
    nada(tg)
    // tampoco después de quitarle el acceso: esa conversación lo tuvo
    rmSync(join(raiz, '.puzel', 'servicios', 'apps', 'velas.json'))
    const van = tg.st.enviados.length
    tg.escribe('/cambios')
    await esperar(() => tg.st.enviados.length > van)
    expect(tg.st.enviados.at(-1)!.text).toContain('míralo en Puzel')
  }, 20_000)
  it('lo que piden tus cuentas, la pregunta de Google y un sitio nuevo: solo «espera una respuesta tuya», sin contenido ni botón', async () => {
    const { tg, raiz } = await armar()
    // sin marca ni cuenta: vale por el tipo de pedido, aunque la app todavía no figure como reservada
    tg.escribe('espera')
    await esperar(() => ia().includes('mensaje') && dichos(tg).includes('Trabajando en Velas'))
    const p = puenteDe(raiz)
    const pedir = (x: object) => (p as unknown as { pedirPermiso: (x: object) => Promise<boolean | null> }).pedirPermiso({ app: 'velas', servicio: 'correo-secreto', apodo: 'correo-secreto', herramienta: 'correo-secreto', motivo: 'correo-secreto', detalle: 'correo-secreto', ...x })
    for (const x of [{ tipo: 'leer', tema: 'google' }, { tipo: 'enviar', mensaje: { texto: 'correo-secreto' } }, { tipo: 'escribir', accion: { que: 'evento', titulo: 'correo-secreto' } }, { tipo: 'google', google: { texto: 'correo-secreto' } }, { tipo: 'salida', servicio: 'correo-secreto.cl', sitio: 'correo-secreto.cl' }]) {
      const van = tg.st.enviados.length
      const r = pedir(x)
      await esperar(() => tg.st.enviados.length > van)
      await rato(60)
      expect([x.tipo, tg.st.enviados.slice(van).map((e) => [e.text, e.reply_markup])]).toEqual([x.tipo, [['Velas: la IA espera una respuesta tuya. Se contesta solo en Puzel, en tu computador.', undefined]]])
      // sigue esperando en Puzel, y nada desde el celular la contestó
      expect(p.pendientes('velas')).toHaveLength(1)
      p.decidir(p.pendientes('velas')[0]!.id, false)
      expect(await r).toBe(false)
    }
    nada(tg)
  }, 20_000)
  it('cuando la IA no contesta y el chat insiste, la causa no sale en una app reservada; en las demás, tapada', async () => {
    type Adentro = { vivos: Map<string, unknown>; alSalir: (app: string, v: unknown, s: object) => void }
    for (const reservada of [true, false]) {
      const { tg, raiz, chats } = await armar()
      if (reservada) marcarLeido(raiz, 'velas')
      tg.escribe('espera')
      await esperar(() => ia().includes('mensaje') && dichos(tg).includes('Trabajando en Velas'))
      const c = chats as unknown as Adentro
      const insiste = (veces: number) => c.alSalir('velas', c.vivos.get('velas'), { insiste: { veces, dice: `correo-secreto en /home/ana/velas con sk-abcdefghij1234567890`, falta: 0, agotado: false } })
      tg.st.adelanto = 60_000
      await rato(1300)
      insiste(1)
      await rato(100)
      insiste(9)
      await esperar(() => dichos(tg).includes(reservada ? 'la IA terminó' : 'correo-secreto'))
      const todo = JSON.stringify([tg.st.enviados, tg.st.editados])
      expect([reservada, todo.includes('sk-'), todo.includes('/home/ana'), todo.includes('Lo estoy intentando de nuevo')]).toEqual([reservada, false, false, !reservada])
      if (reservada) nada(tg)
    }
  }, 20_000)
  it('qué apps son reservadas; si no se puede saber, también', () => {
    const raiz = join(tmp, `r${++k}`)
    unaApp(raiz)
    const va = (x: Partial<Parameters<typeof appReservada>[2]> = {}) => appReservada(raiz, 'velas', { modelo: 'haiku', convs: [], ...x })
    const conv = { id: 'c1', modelo: 'haiku' }
    expect(va({ convs: [conv, { ...conv, id: 'c2', cuentas: true }], suya: 'c1' })).toBe(false)
    for (const x of [{ modelo: 'local/ollama-1/x' }, { convs: [{ ...conv, modelo: 'local/ollama-1/x' }] }, { convs: [{ ...conv, local: true as const }] }, { convs: [{ ...conv, cuentas: true as const }], suya: 'c1' }]) expect([x, va(x)]).toEqual([x, true])
    // con acceso al correo o a Notion, aunque todavía no lea nada
    const acceso = vi.spyOn(cuentasDe(raiz), 'personalesDe').mockReturnValue([{ id: 'c1' }] as never)
    expect(va()).toBe(true)
    acceso.mockRestore()
    expect(va()).toBe(false)
    // dos IA, con el cuaderno que no se entiende
    mkdirSync(join(raiz, '.puzel', 'equipo'), { recursive: true })
    writeFileSync(join(raiz, '.puzel', 'equipo', 'velas.json'), '{')
    expect(va()).toBe(true)
  })
  it('una app que conversó con la IA del computador: solo avisos, y no se pasa sola a una de internet', async () => {
    const { tg, raiz } = await armar()
    chatDe(raiz, { local: true })
    tg.escribe('dice:correo-secreto')
    await esperar(() => dichos(tg).includes('la IA terminó'))
    nada(tg)
    const b = await armar()
    chatDe(b.raiz, { agente: 'opencode', modelo: 'local/ollama-1/x' })
    b.tg.escribe('dice:hola')
    await esperar(() => dichos(b.tg).includes('no está disponible'))
    expect(ia()).toBe('')
  }, 20_000)
  it('se avisa al emparejar', async () => {
    const { tg } = await armar()
    expect(tg.st.enviados[0]!.text).toContain('aquí solo te aviso')
  })
})

describe('otras partes de Puzel', () => {
  it('con dos IA trabajando en la app no parte otro mensaje, ni se deshace', async () => {
    const { tg, t, d } = await armar()
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    tg.boton('Permitir')
    await esperar(() => conBoton(tg, 'Ver o deshacer').length)
    tg.escribe('/cambios')
    await esperar(() => conBoton(tg, 'Deshacer 1').length)
    t.equipo = { resumen: () => ({ andando: true }), cerrar() {}, alDetener() {} } as never
    writeFileSync(registro, '')
    tg.escribe('dice:hola')
    tg.boton('Deshacer 1')
    await esperar(() => veces(tg, 'Dos IA están trabajando en Velas') >= 2)
    expect([ia(), pagina(d)]).toEqual(['', 'nuevo\n'])
    // entre un turno y otro del equipo tampoco
    t.equipo = null
    ;(t as unknown as { enEquipo: Set<string> }).enEquipo.add('velas')
    tg.escribe('dice:hola')
    await esperar(() => dichos(tg).includes('Puzel está trabajando en esta app'))
    expect(ia()).toBe('')
  }, 20_000)
  it('al borrar la app se detiene lo del celular y se olvida lo suyo', async () => {
    const { tg, t, g, raiz, chats } = await armar()
    unaApp(raiz, 'flores', 'Flores')
    tg.escribe('/apps')
    await esperar(() => conBoton(tg, 'Flores').length)
    tg.escribe('espera')
    await esperar(() => dichos(tg).includes('¿Con qué app') && conBoton(tg, 'Velas').length > 1)
    tg.boton('Velas')
    await esperar(() => dichos(tg).includes('Trabajamos en Velas'))
    tg.escribe('/apps')
    await esperar(() => conBoton(tg, 'Velas').length > 2)
    tg.escribe('espera')
    await esperar(() => ia().includes('mensaje'))
    const f = join(raiz, '.puzel', 'celular', 'telegram-memoria.json')
    expect(readFileSync(f, 'utf8')).toContain('velas')
    await t.borrar('velas', { confirmo: 'Velas' })
    expect([readFileSync(f, 'utf8').includes('velas'), g.ver().trabajando, g.ver().pedido, chats.ocupado('velas')]).toEqual([false, false, null, null])
    tg.boton('Velas')
    await esperar(() => tg.st.contestados.at(-1)?.text === 'Ese botón ya no sirve.')
  }, 20_000)
})

describe('órdenes', () => {
  it('elegir app, estado, nueva y ayuda; publicar o borrar no existen', async () => {
    const { tg, raiz, chats } = await armar()
    unaApp(raiz, 'flores', 'Flores_*[x](http://malo)')
    tg.escribe('/apps')
    await esperar(() => conBoton(tg, 'Flores').length)
    tg.boton('Flores')
    await esperar(() => dichos(tg).includes('Trabajamos en Flores_*[x](http://malo)'))
    tg.escribe('dice:listo')
    await esperar(() => dichos(tg).includes('Listo en Flores'))
    expect(chats.lista('flores').conversaciones).toHaveLength(1)
    tg.escribe('/estado')
    await esperar(() => /Flores.*sin nada en curso\nIA: /.test(dichos(tg)))
    tg.escribe('/nueva')
    await esperar(() => dichos(tg).includes('conversación nueva en Flores'))
    tg.escribe('dice:otra vez')
    await esperar(() => veces(tg, 'Listo en Flores') >= 2)
    expect(chats.lista('flores').conversaciones).toHaveLength(2)
    for (const o of ['/publicar', '/borrar', '/conectar x', '/constructor', '/texto x', '/cerrar']) tg.escribe(o)
    await esperar(() => veces(tg, 'No conozco esa orden') >= 6)
    expect(tg.st.ordenes[0]).toMatchObject({ scope: { type: 'chat', chat_id: ANA.id } })
    expect(existsSync(join(raiz, 'flores'))).toBe(true)
  }, 20_000)
  it('en inglés, las órdenes y los textos van en inglés', async () => {
    ponerIdioma('en')
    const { g, tg } = await armar({}, false)
    await g.conectar(CLAVE)
    tg.escribe((await g.emparejar()).codigo!.texto)
    await esperar(() => tg.st.ordenes.length && tg.st.enviados.length)
    expect(tg.st.ordenes[0].commands.map((c: any) => c.command)).toEqual(['apps', 'status', 'changes', 'stop', 'file', 'new', 'help'])
    tg.escribe('/stop')
    await esperar(() => dichos(tg).includes('There is nothing to stop'))
    expect(dichos(tg)).not.toMatch(/[áéíóúñ¿¡]/)
  })
})

describe('caídas y cortes', () => {
  it('tras reiniciar no repite lo hecho y avisa lo que quedó a la mitad', async () => {
    const { tg, g, chats, abrir } = await armar()
    tg.escribe('espera')
    await esperar(() => ia().includes('mensaje'))
    // Telegram no alcanzó a saber que ya se leyó: lo vuelve a entregar
    const repetido = { update_id: tg.st.sigue, ...tg.mensaje('espera') }
    g.parar()
    chats.cerrar()
    tg.st.cola = [repetido]
    const guardado = tg.st.sigue + 1
    const b = abrir()
    b.g.partir()
    await esperar(() => dichos(tg).includes('se cerró o se apagó'))
    await rato()
    expect(tg.st.offsets.at(-1)).toBe(guardado)
    expect(ia().match(/^mensaje /gm)).toHaveLength(1)
  }, 20_000)
  it('un mensaje repetido por Telegram no se hace dos veces', async () => {
    const { tg } = await armar()
    tg.escribe('dice:una')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    // se le entrega igual, aunque ya se pidió desde el siguiente
    tg.st.fallas.set('getUpdates', [{ s: 200, j: { ok: true, result: [{ update_id: tg.st.sigue, ...tg.mensaje('dice:una') }] } }])
    await esperar(() => !tg.st.fallas.get('getUpdates')!.length)
    await rato()
    expect(ia().match(/^mensaje /gm)).toHaveLength(1)
  }, 20_000)
  it('lo que llegó con el computador apagado se pregunta antes; vale la hora de Telegram, no la del computador', async () => {
    const { tg, g, abrir } = await armar()
    g.parar()
    const viejo = { date: Math.floor(Date.now() / 1000) - 600 }
    tg.poner(tg.mensaje('dice:uno', viejo), tg.mensaje('dice:dos', viejo))
    abrir().g.partir()
    await esperar(() => conBoton(tg, 'Hacerlo ahora').length)
    expect(conBoton(tg, 'Hacerlo ahora')[0]!.text).toContain('Llegaron 2 mensajes')
    await rato()
    expect(ia()).toBe('')
    tg.boton('Hacerlo ahora')
    tg.boton('Hacerlo ahora')
    await esperar(() => tg.st.contestados.length === 2)
    expect(tg.st.contestados.map((c) => c.text ?? '').sort()).toEqual(['', 'Ese botón ya no sirve.'])
    await esperar(() => ia().includes('mensaje "dice:dos"'))
    expect(ia()).not.toContain('dice:uno')
    // el reloj del computador quedó diez minutos atrás: lo recién escrito igual es nuevo
    tg.st.adelanto = 600_000
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    await rato(1200)
    tg.escribe('dice:tres')
    await esperar(() => ia().includes('dice:tres'))
  }, 20_000)
  it('la numeración vieja no se usa después de unos días (Telegram la cambia tras una semana)', async () => {
    const { tg, g, raiz, abrir } = await armar()
    g.parar()
    const f = join(raiz, '.puzel', 'celular', 'telegram-memoria.json')
    writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, 'utf8')), sigue: 5_000_000, cuando: Date.now() - 8 * 86_400_000 }))
    tg.escribe('dice:hola')
    abrir().g.partir()
    await esperar(() => ia().includes('dice:hola'))
  }, 20_000)
  it('red cortada y 429: espera lo que pide Telegram y sigue, sin perder el mensaje', async () => {
    const { tg, g } = await armar()
    tg.st.fallas.set('getUpdates', ['corta', 'corta', 'corta', { s: 502, j: {} }])
    await esperar(() => g.ver().estado === 'red')
    await esperar(() => g.ver().estado === 'escuchando')
    const van = tg.st.enviados.length
    tg.st.fallas.set('sendMessage', ['corta', { s: 429, j: { ok: false, error_code: 429, description: 'Too Many Requests: retry after 1', parameters: { retry_after: 1 } } }])
    const antes = Date.now()
    tg.escribe('/ayuda')
    await esperar(() => tg.st.enviados.length > van)
    expect(Date.now() - antes).toBeGreaterThan(950)
  }, 20_000)
  it('clave cambiada en BotFather: deja de insistir y lo dice', async () => {
    const { tg, g } = await armar()
    tg.st.clave = 'otra'
    await esperar(() => g.ver().estado === 'clave')
    const van = tg.st.pedidos.length
    await rato()
    expect(tg.st.pedidos.length).toBe(van)
  })
  it('otro programa con el mismo bot (409): lo dice y no insiste seguido', async () => {
    const { tg, g } = await armar()
    tg.st.fallas.set('getUpdates', Array.from({ length: 9 }, () => ({ s: 409, j: { ok: false, error_code: 409, description: 'Conflict: terminated by other getUpdates request' } })))
    await esperar(() => g.ver().estado === 'otro')
    await rato()
    expect(tg.st.fallas.get('getUpdates')!.length).toBe(8)
  })
  it('sin poder anotar por dónde va, no hace nada: al volver lo repetiría', async () => {
    const { tg, g, raiz } = await armar()
    const c = join(raiz, '.puzel', 'celular')
    await rato(50)
    rmSync(join(c, 'telegram-memoria.json'))
    mkdirSync(join(c, 'telegram-memoria.json')) // como un disco lleno: no se puede escribir encima
    tg.escribe('dice:hola')
    await esperar(() => g.ver().estado === 'disco')
    expect(ia()).toBe('')
  })
  it('un solo Puzel lee: el segundo espera, y toma el turno cuando el primero se cierra', async () => {
    const { tg, g, abrir } = await armar()
    const b = abrir()
    b.g.partir()
    await esperar(() => b.g.ver().estado === 'otra_copia')
    tg.escribe('dice:hola')
    await esperar(() => dichos(tg).includes('Listo en Velas'))
    expect(ia().match(/^mensaje /gm)).toHaveLength(1)
    await expect(b.g.desemparejar().then(() => b.g.emparejar())).rejects.toThrow('otro Puzel')
    // desemparejar desde la otra ventana también corta a este
    await esperar(() => g.ver().estado === 'sin_persona')
  }, 20_000)
  it('el candado de un Puzel que murió se toma cuando deja de latir', async () => {
    const { g, raiz, tg } = await armar({}, false)
    await g.conectar(CLAVE)
    const f = join(raiz, '.puzel', 'celular', 'telegram.candado')
    writeFileSync(f, 'otro')
    await expect(g.emparejar()).rejects.toThrow('otro Puzel')
    utimesSync(f, new Date(Date.now() - 60_000), new Date(Date.now() - 60_000))
    tg.escribe((await g.emparejar()).codigo!.texto)
    await esperar(() => g.ver().persona)
  })
})

describe('desemparejar y apagar', () => {
  it('corta todo en el acto: detiene la IA, los botones no sirven y no sale nada más', async () => {
    const { tg, g, chats, d } = await armar()
    tg.escribe('Cambia')
    await esperar(() => conBoton(tg, 'Permitir').length)
    const p = conBoton(tg, 'Permitir')[0]!
    await g.desemparejar()
    expect([chats.ocupado('velas'), g.ver().persona, g.ver().estado, g.ver().ultimo]).toEqual([null, null, 'sin_persona', null])
    const van = [tg.st.enviados.length, tg.st.editados.length]
    tg.boton('Permitir', { en: p })
    tg.escribe('dice:hola')
    await rato()
    expect([tg.st.enviados.length, tg.st.editados.length, pagina(d)]).toEqual([...van, 'viejo\n'])
    // con otro código escuchando, el de antes sigue fuera
    await g.emparejar()
    tg.escribe('dice:hola')
    tg.boton('Permitir', { en: p })
    await rato()
    expect([tg.st.enviados.length, ia().includes('dice:hola'), ia().includes('allow')]).toEqual([van[0], false, false])
  }, 20_000)
  it('con el disco lleno igual se desempareja', async () => {
    const { tg, g, raiz } = await armar()
    const c = join(raiz, '.puzel', 'celular')
    const escribir = vi.spyOn(g as unknown as { ponerConfig: () => void }, 'ponerConfig').mockImplementation(() => { throw new Error('ENOSPC') })
    await g.desemparejar()
    escribir.mockRestore()
    expect([g.ver().bot, existsSync(join(c, 'telegram.json'))]).toEqual([null, false])
    tg.escribe('dice:hola')
    await rato()
    expect(ia()).toBe('')
  })
  it('apagado no escucha; quitar olvida la clave', async () => {
    const { tg, g, raiz } = await armar()
    await g.encender(false)
    expect(g.ver()).toMatchObject({ estado: 'apagado', persona: { id: ANA.id } })
    const van = tg.st.pedidos.length
    tg.escribe('dice:hola')
    await rato()
    expect([tg.st.pedidos.length, ia()]).toEqual([van, ''])
    await g.encender(true)
    await esperar(() => ia().includes('dice:hola'))
    await g.quitar()
    expect(g.ver()).toMatchObject({ bot: null, persona: null, estado: 'sin_bot' })
    expect(readdirSync(join(raiz, '.puzel', 'celular'))).toEqual([])
  }, 20_000)
})
