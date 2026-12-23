import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { Chats, type Evento, type Ganchos } from '../src/chat'
import { deAdentro, Foto, LectorCodex, parcheDe, sinCarpeta, soloMira, TextoVivo } from '../src/chat-codex'
import { Taller } from '../src/taller'

const antes = { PATH: process.env.PATH, CODEX_HOME: process.env.CODEX_HOME }
const tmp = mkdtempSync(join(tmpdir(), 'puzel-chat-codex-'))
const casa = join(tmp, 'casa')
const registro = join(tmp, 'codex.log')
/** Un pase inventado, armado aquí: que vence en `horas` y se reconoce por `quien`. */
const pase = (quien: string, horas = 48) => [{ alg: 'none' }, { exp: Math.floor(Date.now() / 1000) + horas * 3600, quien }, { firma: quien }].map((x) => Buffer.from(JSON.stringify(x)).toString('base64url')).join('.')
const sesion = (p: string | null) => (p ? writeFileSync(join(casa, 'auth.json'), JSON.stringify({ tokens: { access_token: p, account_id: 'cuenta-1' } })) : rmSync(join(casa, 'auth.json'), { force: true }))
const nuevo = pase('nuevo')

beforeAll(() => {
  process.env.PUZEL_SIN_ENCIERRO = '1'
  mkdirSync(join(tmp, 'bin'))
  mkdirSync(casa)
  writeFileSync(join(tmp, 'nuevo.json'), JSON.stringify({ tokens: { access_token: nuevo, account_id: 'cuenta-1' } }))
  // Codex falso: `app-server`, un JSON por renglón. Lo que hace depende de lo que se le escribe
  writeFileSync(join(tmp, 'bin', 'codex'), `#!/usr/bin/env node
const fs = require('node:fs'), rl = require('node:readline'), cp = require('node:child_process')
const nota = (x) => fs.appendFileSync(${JSON.stringify(registro)}, JSON.stringify(x) + '\\n')
const out = (o) => void process.stdout.write(JSON.stringify(o) + '\\n')
const D = process.cwd(), S = { threadId: 'hilo-1', turnId: '' }
const espera = new Map()
let n = 100, turnos = 0, politica = ''
const pide = (method, params) => new Promise((ok) => { espera.set(++n, ok); out({ id: n, method, params: { ...S, ...params } }) })
const avisa = (method, params) => out({ method, params: { ...S, ...params } })
const id = (x) => x + '-' + process.pid + '-' + n + '-' + turnos
const dice = (texto, trozos) => { const i = id('m'); for (const t of trozos || []) avisa('item/agentMessage/delta', { itemId: i, delta: t }); avisa('item/completed', { item: { type: 'agentMessage', id: i, text: texto } }) }
async function comando(c, pregunta = politica === 'untrusted', donde = D) {
  const item = { type: 'commandExecution', id: id('c'), command: "/bin/bash -lc '" + c + "'", startedAtMs: Date.now(), status: 'inProgress' }
  avisa('item/started', { item })
  if (pregunta && (await pide('item/commandExecution/requestApproval', { itemId: item.id, command: item.command, cwd: donde })).result?.decision !== 'accept') return avisa('item/completed', { item: { ...item, status: 'declined' } })
  await new Promise((ok) => setTimeout(ok, 80))
  const r = cp.spawnSync('bash', ['-c', c], { cwd: D, encoding: 'utf8' })
  avisa('item/completed', { item: { ...item, status: 'completed', aggregatedOutput: r.stdout, exitCode: 0 } })
}
async function cambio(changes, hacer, extra) {
  const item = { type: 'fileChange', id: id('f'), changes, startedAtMs: Date.now(), status: 'inProgress' }
  avisa('item/started', { item })
  if (politica === 'untrusted' && (await pide('item/fileChange/requestApproval', { itemId: item.id, ...extra })).result?.decision !== 'accept') return avisa('item/completed', { item: { ...item, status: 'declined' } })
  hacer()
  avisa('item/completed', { item: { ...item, status: 'completed' } })
}
const guion = {
  hola: () => dice('Hola: mira [page.tsx](' + D + '/src/page.tsx).', ['Hola: mira [page.tsx](' + D.slice(0, 9), D.slice(9) + '/sr', 'c/page.tsx).']),
  entero: () => dice('Sin pedazos en ' + D + '.'),
  comando: () => comando('sed -i s/viejo/nuevo/ src/page.tsx; printf "uno\\\\ndos\\\\n" > creado.txt; rm borrar.txt'),
  cambio: () => cambio([{ path: D + '/src/page.tsx', kind: { type: 'update', move_path: null }, diff: '@@ -1 +1 @@\\n-viejo\\n+nuevo\\n' }, { path: D + '/otro.txt', kind: { type: 'add' }, diff: 'a\\nb\\n' }], () => { fs.writeFileSync('src/page.tsx', 'nuevo\\n'); fs.writeFileSync('otro.txt', 'a\\nb\\n') }),
  fuera: () => cambio([{ path: ${JSON.stringify(join(tmp, 'ajeno.txt'))}, kind: { type: 'add' }, diff: 'x\\n' }], () => {}),
  aparte: () => comando('ls', true, D + '/src'),
  raiz: () => cambio([{ path: D + '/otro.txt', kind: { type: 'add' }, diff: 'x\\n' }], () => fs.writeFileSync('otro.txt', 'x\\n'), { grantRoot: '/' }),
  gancho: () => cambio([{ path: D + '/.git/hooks/pre-commit', kind: { type: 'add' }, diff: 'x\\n' }], () => {}),
  config: () => cambio([{ path: D + '/OpenCode.json', kind: { type: 'add' }, diff: 'x\\n' }], () => {}),
  lento: async () => { await comando('echo a > alcanzo.txt'); await new Promise(() => {}) },
  raro: async () => { const r = await pide('item/tool/requestUserInput', { questions: [] }); dice(r.error ? 'me dijo que no' : 'contestó') },
  vence: async () => { const r = await pide('account/chatgptAuthTokens/refresh', { reason: 'unauthorized' }); nota({ renovado: r.result?.accessToken ?? null }); if (!r.result) return { message: 'refresh failed', codexErrorInfo: 'other' }; dice('sigo') },
  cupo: () => { avisa('error', { error: { message: 'cae y vuelve' }, willRetry: true }); const error = { message: 'You have hit your usage limit', codexErrorInfo: 'usageLimitExceeded' }; avisa('error', { error, willRetry: false }); return error },
}
rl.createInterface({ input: process.stdin }).on('line', async (l) => {
  const m = JSON.parse(l), p = m.params ?? {}
  if (!m.method) return espera.get(m.id)?.(m)
  if (m.id !== undefined) nota({ method: m.method, params: p, args: process.argv.slice(2) })
  const ok = (result) => out({ id: m.id, result })
  if (m.method === 'initialize' || m.method === 'account/login/start') return ok({})
  if (m.method === 'account/read') { if (p.refreshToken && fs.existsSync(${JSON.stringify(join(tmp, 'renueva'))})) fs.copyFileSync(${JSON.stringify(join(tmp, 'nuevo.json'))}, ${JSON.stringify(join(casa, 'auth.json'))}); return ok({}) }
  if (m.method === 'thread/start') return ok({ thread: { id: 'hilo-1' } })
  if (m.method === 'thread/resume') return p.threadId === 'hilo-1' ? ok({ thread: { id: 'hilo-1' } }) : out({ id: m.id, error: { message: 'no rollout found' } })
  if (m.method !== 'turn/start') return
  politica = p.approvalPolicy
  S.turnId = 't' + ++turnos
  ok({ turn: { id: S.turnId } })
  avisa('turn/started', { turn: { id: S.turnId } })
  // un ayudante habla en su propia conversación: ni se muestra ni termina el mensaje
  out({ method: 'item/completed', params: { threadId: 'otro', item: { type: 'agentMessage', id: 'ajeno', text: 'no me muestres' } } })
  out({ method: 'turn/completed', params: { threadId: 'otro', turn: { status: 'completed' } } })
  const error = await guion[p.input[0].text.split(/\\s/)[0]]()
  avisa('turn/completed', { turn: { id: S.turnId, status: error ? 'failed' : 'completed', error: error ?? null } })
})
`)
  chmodSync(join(tmp, 'bin', 'codex'), 0o755)
  process.env.PATH = `${join(tmp, 'bin')}:${antes.PATH}`
  process.env.CODEX_HOME = casa
})
beforeEach(() => {
  writeFileSync(registro, '')
  rmSync(join(tmp, 'renueva'), { force: true })
  sesion(pase('primero'))
})
afterAll(() => {
  process.env.PATH = antes.PATH
  if (antes.CODEX_HOME === undefined) delete process.env.CODEX_HOME
  else process.env.CODEX_HOME = antes.CODEX_HOME
  delete process.env.PUZEL_SIN_ENCIERRO
  rmSync(tmp, { recursive: true, force: true })
})

class ConCodex extends Chats {
  override programas() {
    return [{ agente: 'codex', modelo: 'gpt-6-luna' }] as unknown as ReturnType<Chats['programas']>
  }
}
let k = 0
function abre(permisos: string, g: Ganchos = {}) {
  const raiz = join(tmp, `taller-${++k}`)
  const d = join(raiz, 'velas')
  mkdirSync(join(d, '.puzel'), { recursive: true })
  mkdirSync(join(d, 'src'))
  writeFileSync(join(d, 'src', 'page.tsx'), 'viejo\n')
  writeFileSync(join(d, 'borrar.txt'), 'chao\n')
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Velas', tipo: 'tienda', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
  const c = new ConCodex(new Taller(raiz), g)
  const conv = c.nueva('velas', { agente: 'codex', modelo: 'gpt-6-luna', permisos }).id
  const ver = () => c.ver('velas', conv)
  const de = <T extends Evento['tipo']>(tipo: T) => ver().eventos.filter((e): e is Extract<Evento, { tipo: T }> => e.tipo === tipo)
  const espera = async (f: () => boolean) => {
    for (let i = 0; i < 200 && !f(); i++) await new Promise((ok) => setTimeout(ok, 50))
    expect(f()).toBe(true)
  }
  /** Escribe y espera el fin, contestando los permisos con `si`. Devuelve los eventos de ese mensaje. */
  const dile = async (texto: string, si = true, mas: Record<string, unknown> = {}) => {
    const n = ver().eventos.length
    await c.enviar('velas', conv, { texto, ...mas })
    await espera(() => {
      for (const p of de('permiso')) if (!p.respuesta && c.ocupado('velas')) c.permiso('velas', conv, { permiso: p.id, si })
      return !c.ocupado('velas')
    })
    return ver().eventos.slice(n)
  }
  return { c, d, conv, ver, de, espera, dile, lee: (f: string) => readFileSync(join(d, f), 'utf8') }
}
const pedidos = () => readFileSync(registro, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as { method?: string; params: any; args: string[]; renovado?: string | null })
const tipos = (es: Evento[]) => es.map((e) => e.tipo)

it('hola: contesta en vivo, sin rutas completas, sin repetirse y sin oír a otros', async () => {
  const x = abre('cambios', { puedeGastar: () => false })
  const vivos: string[] = []
  x.c.escuchar('velas', x.conv, (l) => vivos.push(l))
  const es = await x.dile('hola', true, { adjuntos: [{ tipo: 'imagen', nombre: 'a.png', mime: 'image/png', datos: 'AAAA' }] })
  expect(tipos(es)).toEqual(['usuario', 'texto', 'fin'])
  expect(x.de('texto')[0]!.texto).toBe('Hola: mira [page.tsx](src/page.tsx).')
  expect(vivos.filter((l) => l.includes('"tipo":"texto"')).length).toBeGreaterThan(1)
  expect(vivos.join('')).not.toContain(x.d)
  await x.dile('entero')
  expect(x.de('texto')[1]!.texto).toBe('Sin pedazos en la carpeta de tu app.')
  expect(x.ver().sesion).toBe('hilo-1')
  const ps = pedidos()
  expect(ps.filter((p) => p.method === 'initialize').length).toBe(1) // el mismo programa para los dos mensajes
  expect(ps.find((p) => p.method === 'account/login/start')!.params).toMatchObject({ type: 'chatgptAuthTokens', chatgptAccountId: 'cuenta-1' })
  expect(ps.find((p) => p.method === 'thread/start')!.params).toMatchObject({ cwd: x.d, model: 'gpt-6-luna', approvalPolicy: 'untrusted', approvalsReviewer: 'user', developerInstructions: expect.stringContaining('la persona no programa') })
  expect(ps.find((p) => p.method === 'turn/start')!.params.input[1]).toEqual({ type: 'image', url: 'data:image/png;base64,AAAA' })
  x.c.cerrar()
}, 30_000)

it('un comando: pregunta entero, «no» no hace nada, «sí» muestra lo que cambió y se deshace', async () => {
  const x = abre('cambios')
  const no = await x.dile('comando', false)
  expect(tipos(no)).toEqual(['usuario', 'paso', 'permiso', 'fin'])
  expect(no[1]).toMatchObject({ estado: 'fallo' })
  expect([x.lee('src/page.tsx'), existsSync(join(x.d, 'creado.txt'))]).toEqual(['viejo\n', false])
  const si = await x.dile('comando')
  const p = si.find((e) => e.tipo === 'permiso') as Extract<Evento, { tipo: 'permiso' }>
  expect(p.frase).toMatch(/^¿Puedo correr sed -i/)
  expect(p.detalle).toMatch(/^\/bin\/bash -lc 'sed .*rm borrar\.txt'$/)
  expect(p.comando).toMatch(/^sed .*rm borrar\.txt$/)
  expect(p).not.toHaveProperty('incierto')
  const cs = x.de('cambio')
  expect(cs.map((e) => [e.archivo, e.diff, e.nuevo, e.deshacible])).toEqual([
    ['borrar.txt', '@@ -1,1 +0,0 @@\n-chao', false, true],
    ['creado.txt', '@@ -0,0 +1,2 @@\n+uno\n+dos', true, true],
    ['src/page.tsx', '@@ -1,1 +1,1 @@\n-viejo\n+nuevo', false, true],
  ])
  expect((si.at(-1) as Extract<Evento, { tipo: 'fin' }>).archivos).toEqual(['borrar.txt', 'creado.txt', 'src/page.tsx'])
  for (const e of cs) x.c.deshacer('velas', x.conv, { cambio: e.id })
  expect([x.lee('src/page.tsx'), x.lee('borrar.txt'), existsSync(join(x.d, 'creado.txt'))]).toEqual(['viejo\n', 'chao\n', false])
  x.c.cerrar()
}, 30_000)

it('un cambio avisado: en «cambios» va solo, en «preguntar» pregunta, y nunca se cuenta dos veces', async () => {
  const x = abre('cambios')
  const es = await x.dile('cambio')
  expect(tipos(es)).toEqual(['usuario', 'paso', 'cambio', 'cambio', 'fin'])
  expect(x.de('cambio').map((e) => [e.archivo, e.diff, e.nuevo])).toEqual([['otro.txt', '@@ -0,0 +1,2 @@\n+a\n+b', true], ['src/page.tsx', '@@ -1,1 +1,1 @@\n-viejo\n+nuevo', false]])
  for (const e of x.de('cambio')) x.c.deshacer('velas', x.conv, { cambio: e.id })
  expect([x.lee('src/page.tsx'), existsSync(join(x.d, 'otro.txt'))]).toEqual(['viejo\n', false])
  // lo que la persona cambia entremedio no es de la IA
  writeFileSync(join(x.d, 'mio.txt'), 'mío\n')
  const no = await x.dile('cambio', false, { permisos: 'preguntar' })
  expect(tipos(no)).toEqual(['usuario', 'paso', 'permiso', 'fin'])
  // el celular mira cada archivo del pedido
  expect((no.find((e) => e.tipo === 'permiso') as Extract<Evento, { tipo: 'permiso' }>).rutas?.length).toBeGreaterThan(0)
  expect(no[2]).toMatchObject({ frase: '¿Puedo cambiar archivos?', detalle: 'src/page.tsx\n@@ -1 +1 @@\n-viejo\n+nuevo\n\n\notro.txt\n@@ -0,0 +1,2 @@\n+a\n+b' })
  expect(x.lee('src/page.tsx')).toBe('viejo\n')
  // sin preguntar nada
  const todo = await x.dile('comando', true, { permisos: 'todo' })
  expect(tipos(todo)).toEqual(['usuario', 'paso', 'cambio', 'cambio', 'cambio', 'fin'])
  expect(pedidos().filter((p) => p.method === 'turn/start').map((p) => p.params.approvalPolicy)).toEqual(['untrusted', 'untrusted', 'never'])
  x.c.cerrar()
}, 30_000)

it('fuera de la app: se pregunta aunque los cambios vayan solos, y nunca aparece como cambio', async () => {
  const x = abre('cambios')
  const es = await x.dile('fuera')
  expect(tipos(es)).toEqual(['usuario', 'paso', 'permiso', 'fin'])
  expect(es[2]).toMatchObject({ detalle: expect.stringContaining(join(tmp, 'ajeno.txt')) })
  expect((es.at(-1) as Extract<Evento, { tipo: 'fin' }>).archivos).toEqual([])
  // pedir permiso sobre otra carpeta tampoco va solo
  expect(tipos(await x.dile('raiz', false))).toEqual(['usuario', 'paso', 'permiso', 'fin'])
  // y para el celular quedan como inciertos, igual que un comando que corre en otra carpeta
  expect(x.de('permiso').at(-1)).toHaveProperty('incierto', true)
  await x.dile('aparte', false)
  expect(x.de('permiso').at(-1)).toMatchObject({ comando: 'ls', incierto: true })
  // un gancho de Git correría después en la terminal de la persona: nunca sin preguntar
  for (const que of ['gancho', 'config']) expect(tipos(await x.dile(que, false))).toEqual(['usuario', 'paso', 'permiso', 'fin'])
  // un enlace que apunta afuera no se lee
  writeFileSync(join(tmp, 'ajeno.txt'), 'secreto de la persona')
  symlinkSync(join(tmp, 'ajeno.txt'), join(x.d, 'enlace.txt'))
  symlinkSync(tmp, join(x.d, 'carpeta'))
  await x.dile('comando')
  expect(JSON.stringify(x.ver())).not.toContain('secreto de la persona')
  expect(x.de('cambio').map((e) => e.archivo)).toEqual(['borrar.txt', 'creado.txt', 'src/page.tsx'])
  rmSync(join(tmp, 'ajeno.txt'))
  x.c.cerrar()
}, 30_000)

it('detener corta de verdad; después sigue la misma conversación, y si ya no está parte otra', async () => {
  const x = abre('todo')
  await x.c.enviar('velas', x.conv, { texto: 'lento' })
  await x.espera(() => x.de('cambio').length === 1)
  await x.c.detener('velas', x.conv)
  expect(x.ver().eventos.at(-1)).toMatchObject({ tipo: 'fin', detenido: true, archivos: ['alcanzo.txt'] })
  await x.dile('hola')
  expect(pedidos().filter((p) => p.method === 'thread/resume').map((p) => p.params)).toMatchObject([{ threadId: 'hilo-1', cwd: x.d, approvalPolicy: 'never', approvalsReviewer: 'user' }])
  x.c.cerrar()
  const f = join(tmp, `taller-${k}`, '.puzel', 'chats', 'velas', `${x.conv}.json`)
  writeFileSync(f, readFileSync(f, 'utf8').replace('"sesion":"hilo-1"', '"sesion":"hilo-perdido"'))
  const otra = new ConCodex(new Taller(join(tmp, `taller-${k}`)))
  await otra.enviar('velas', x.conv, { texto: 'hola' })
  await x.espera(() => !otra.ocupado('velas'))
  expect(pedidos().filter((p) => p.method === 'thread/resume').at(-1)!.params.threadId).toBe('hilo-perdido')
  expect(otra.ver('velas', x.conv)).toMatchObject({ sesion: 'hilo-1' })
  expect(otra.ver('velas', x.conv).eventos.at(-2)).toMatchObject({ tipo: 'texto' })
  otra.cerrar()
}, 30_000)

it('detener y escribir enseguida: lo que el anterior alcanzó a decir no corta el mensaje nuevo', async () => {
  const x = abre('todo')
  // con muchos archivos, comparar demora: los avisos del que se detuvo llegan tarde
  mkdirSync(join(x.d, 'muchos'))
  for (let i = 0; i < 4000; i++) writeFileSync(join(x.d, 'muchos', `${i}.txt`), 'x')
  await x.c.enviar('velas', x.conv, { texto: 'corto' })
  await x.c.detener('velas', x.conv)
  const es = await x.dile('hola')
  expect(tipos(es)).toEqual(['usuario', 'texto', 'fin'])
  x.c.cerrar()
}, 30_000)

it('la sesión: se renueva a mitad de camino; si no se puede, lo dice; sin sesión no abre', async () => {
  const x = abre('cambios')
  writeFileSync(join(tmp, 'renueva'), '')
  expect(tipos(await x.dile('vence'))).toEqual(['usuario', 'texto', 'fin'])
  expect(pedidos().find((p) => 'renovado' in p)!.renovado).toBe(nuevo)
  rmSync(join(tmp, 'renueva'))
  const es = await x.dile('vence')
  expect(tipos(es)).toEqual(['usuario', 'error', 'fin'])
  expect(JSON.stringify(es)).not.toContain('refresh failed')
  const dice = (es[1] as Extract<Evento, { tipo: 'error' }>).texto
  x.c.cerrar()
  sesion(null)
  const y = abre('cambios')
  const sin = await y.dile('hola')
  expect(tipos(sin)).toEqual(['usuario', 'error', 'fin'])
  expect((sin[1] as Extract<Evento, { tipo: 'error' }>).texto).toBe(dice)
  expect(JSON.stringify([x.ver(), y.ver()])).not.toContain(nuevo)
}, 30_000)

it('el cupo agotado se dice una vez, y lo que Puzel no sabe contestar no deja a Codex esperando', async () => {
  const x = abre('cambios')
  const es = await x.dile('cupo')
  expect(tipos(es)).toEqual(['usuario', 'error', 'fin'])
  expect(JSON.stringify(es)).not.toMatch(/usage limit|cae y vuelve/)
  expect((await x.dile('raro'))[1]).toMatchObject({ tipo: 'texto', texto: 'me dijo que no' })
  x.c.cerrar()
}, 30_000)

it('entre dos comandos: lo que cambió la persona no se cuenta, y lo de un comando que sigue andando sí', async () => {
  const d = join(tmp, 'foto')
  mkdirSync(join(d, 'node_modules'), { recursive: true })
  writeFileSync(join(d, 'a.txt'), 'a\n')
  const f = new Foto(d)
  await f.toma()
  writeFileSync(join(d, 'persona.txt'), 'x\n')
  writeFileSync(join(d, 'node_modules', 'x.js'), 'x\n')
  writeFileSync(join(d, 'foto.png'), Buffer.from([0, 1, 2]))
  expect(await f.compara({ desde: Date.now() + 1000 })).toEqual([])
  writeFileSync(join(d, 'a.txt'), 'b\n')
  expect(await f.compara({ desde: Date.now() - 1000 })).toEqual([{ archivo: 'a.txt', antes: 'a\n', despues: 'b\n' }])
  expect(await f.compara()).toEqual([])
  // pasa los topes: no muestra nada, y no insiste
  const g = new Foto(d, { archivos: 1, memoria: 1e6, ms: 5000, cambios: 10 })
  await g.toma()
  expect([g.sabe('a.txt'), await g.compara()]).toEqual([false, []])

  const l = new LectorCodex('/app')
  l.sesion = 's'
  const item = (id: string, startedAtMs: number) => ({ item: { type: 'commandExecution', id, command: 'x', startedAtMs, status: 'completed' } })
  l.leer('item/started', item('1', 1000))
  l.leer('item/started', item('2', 5000))
  expect(l.leer('item/completed', item('2', 5000)).at(-1)!.mira).toEqual({ id: '2', desde: 950 })
})

it('arma parches como los de git, saca el comando de adentro y corta las rutas a medias', () => {
  const diez = Array.from({ length: 20 }, (_, i) => `r${i + 1}`)
  const otro = diez.map((l, i) => (i === 1 ? 'DOS' : i === 15 ? 'X\nY' : l))
  expect(parcheDe(diez.join('\n'), otro.join('\n'))).toBe('@@ -1,5 +1,5 @@\n r1\n-r2\n+DOS\n r3\n r4\n r5\n@@ -13,7 +13,8 @@\n r13\n r14\n r15\n-r16\n+X\n+Y\n r17\n r18\n r19')
  expect(parcheDe('a\nb\n', 'b\n')).toBe('@@ -1,2 +1,1 @@\n-a\n b')
  expect(parcheDe('b\n', 'b\nc\n')).toBe('@@ -1,1 +1,2 @@\n b\n+c')
  expect(parcheDe(null, '')).toBe('')

  expect(deAdentro("/bin/bash -lc 'npm test'")).toBe('npm test')
  expect(deAdentro(`/bin/bash -lc "echo \\"a\\" "'$b'`)).toBe('echo "a" $b')
  expect(deAdentro('ls -la')).toBe('ls -la')
  expect(deAdentro("/bin/bash -lc 'sin cerrar")).toBe("/bin/bash -lc 'sin cerrar")

  expect(sinCarpeta('/h/app', 'cd /h/app && cat /h/app/src/a.ts /h/app-vieja/b /otra/h/app/c')).toBe('cd . && cat src/a.ts /h/app-vieja/b /otra/h/app/c')
  const texto = 'En /h/app/src/a.ts, en /h/app-vieja/b, en /h/app. Y en /h/ap'
  for (let n = 1; n < 12; n++) {
    const v = new TextoVivo('/h/app')
    let r = ''
    for (let i = 0; i < texto.length; i += n) r += v.suma(texto.slice(i, i + n))
    expect(r + v.termina(texto)).toBe('En src/a.ts, en /h/app-vieja/b, en la carpeta de tu app. Y en /h/ap')
  }
})

it('leer no se pregunta; con cualquier otra cosa, sí', () => {
  for (const c of [
    'cat src/page.tsx', 'ls -la src && cat package.json', "rg -n 'foo(bar)|x$' src | head -40", 'sed -n 1,80p src/a.ts', "sed -n '1,$p' a.ts", 'cd src; pwd; wc -l a.tsx b.tsx', "rg -n x -g '*.tsx'", 'grep -rn "hola mundo" .', `/bin/bash -lc "cat a.txt"`, `/bin/bash -lc 'nl -ba "mi archivo.ts"'`,
  ]) expect(soloMira(c), c).toBe(true)
  for (const c of [
    '', 'npm test', 'cat a > b', 'cat a >> b', 'cat <<EOF > a\nx\nEOF', 'cat a\nrm b', 'cat a & rm b', 'cat a; rm b', 'cat a | tee b', 'cat $(rm b)', 'cat `rm b`', 'cat "$(rm b)"', 'cat "`rm b`"', 'cat <(rm b)', 'X=1 cat a', './cat a', '/tmp/cat a',
    'sed -i s/a/b/ c', "sed -n '1w b' a", "sed -n '1e rm b' a", 'sed -n 1p a -i', 'sed -n 1p -e 1e a', 'rg --pre ./malo x', 'rg --pre=./malo x', 'rg -nz x', 'find . -delete', 'find . -exec rm {} +', 'git status', 'cat a \\\n; rm b', "cat 'a", 'cat a;', `/bin/bash -lc 'cat a' && rm b`, `/bin/bash -lc 'cat a; rm b'`, 'cat {a,b}', 'ls !!',
    'rg x *', 'rg x */malo', 'sed -n 1p *', 'cat a?b', 'cat [a]', 'cat ~/x', "./bash -lc 'cat a'", "/tmp/sh -c 'ls'", "bash -lc 'cat a'", 'rg x "--pre=./malo"',
  ]) expect(soloMira(c), c).toBe(false)
})
