import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { AGENT_INSTRUCTIONS } from '../src/agent'
import { cobroDe, pagaPorUso } from '../src/gasto'
import { t as tr } from '../src/idioma'
import { pedirPropuesta } from '../src/mis-reglas/proponer'
import { mcpCodex, servirTaller, sesionDe, Taller, traducir } from '../src/taller'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-taller-codex-'))
// otras pruebas corren a la vez y también dejan carpetas temporales: aquí se cuentan solo las propias
const TEMPORAL = process.env.TMPDIR
process.env.TMPDIR = join(tmp, 't')
mkdirSync(process.env.TMPDIR)
const PATH = process.env.PATH!
const CASA = process.env.CODEX_HOME
afterAll(() => {
  process.env.PATH = PATH
  if (TEMPORAL === undefined) delete process.env.TMPDIR
  else process.env.TMPDIR = TEMPORAL
  if (CASA === undefined) delete process.env.CODEX_HOME
  else process.env.CODEX_HOME = CASA
})
const base = { nombre: 'Café', descripcion: '', estilo: 'claro', funciones: [], agente: 'codex', modelo: 'gpt-6-luna', tipo: 'pagina' }
/** Un pase inventado que vence en 100 horas. */
const PASE = ['x', Buffer.from(JSON.stringify({ exp: Date.now() / 1000 + 360_000, quien: 'inventado' })).toString('base64url'), 'firma'].join('.')
const RENUEVA = ['renovador', 'inventado'].join('-')

/** Un `codex app-server` de mentira. Deja en la carpeta lo que recibió y todo lo que se ve de los demás procesos. */
const guion = (modo: string) => `#!/usr/bin/env node
const fs = require('node:fs')
const di = (x) => process.stdout.write(JSON.stringify(x) + '\\n')
const avisa = (method, params) => di({ method, params })
const visto = { args: process.argv.slice(2), pedidos: {} }
const lee = (f) => { try { return fs.readFileSync(f, 'latin1') } catch { return '' } }
require('node:readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const m = JSON.parse(l)
  visto.pedidos[m.method] = m.params
  if (m.id === undefined) return
  if (m.method === 'thread/start') return di({ id: m.id, result: { thread: { id: 't' } } })
  di({ id: m.id, result: {} })
  if (m.method !== 'turn/start') return
  const login = visto.pedidos['account/login/start']
  const procesos = fs.readdirSync('/proc').filter((p) => /^\\d+$/.test(p)).map((p) => lee('/proc/' + p + '/cmdline') + lee('/proc/' + p + '/environ')).join('\\n')
  const casa = (d) => fs.readdirSync(d, { withFileTypes: true }).map((e) => (e.isDirectory() ? casa(d + '/' + e.name) : lee(d + '/' + e.name))).join('\\n')
  visto.entro = login.type
  visto.seVe = (procesos + casa(process.env.CODEX_HOME)).includes(login.accessToken)
  visto.miro = procesos.includes('codex-una-vez')
  delete visto.pedidos['account/login/start']
  try { fs.writeFileSync('visto.json', JSON.stringify(visto)) } catch { visto.soloLee = true }
  const uso = (n) => avisa('thread/tokenUsage/updated', { tokenUsage: { total: { totalTokens: n } } })
  const hecho = (item) => avisa('item/completed', { item })
  const modo = ${JSON.stringify(modo)}
  uso(100)
  if (modo === 'mudo') return
  if (modo === 'cupo') return avisa('turn/completed', { turn: { status: 'failed', error: { message: 'You are out.', codexErrorInfo: 'usageLimitExceeded' } } })
  if (modo === 'cuela') return avisa('turn/completed', { turn: { status: 'failed', error: { message: 'raro ' + login.accessToken, codexErrorInfo: 'other' } } })
  if (modo === 'planifica') {
    const codigo = require('node:child_process').spawnSync('curl', ['-s', '-m', '5', '-o', '/dev/null', '-w', '%{http_connect}', 'https://example.com/'], { encoding: 'utf8' }).stdout
    hecho({ type: 'agentMessage', text: JSON.stringify({ tareas: [{ titulo: 'salida ' + codigo + ' solo lee ' + !!visto.soloLee, que: 'x', noTocar: [], comoSeSabe: 'x', delicada: false, necesita: [] }] }) })
    return avisa('turn/completed', { turn: { status: 'completed' } })
  }
  if (modo === 'propone') {
    hecho({ type: 'agentMessage', text: JSON.stringify({ prueba: null, porque: 'solo lee: ' + !!visto.soloLee }) })
    return avisa('turn/completed', { turn: { status: 'completed' } })
  }
  fs.writeFileSync('package.json', '{"scripts":{"build":"mkdir -p dist"}}')
  hecho({ type: 'fileChange', status: 'completed', changes: [{ path: process.cwd() + '/src/page.tsx', kind: { type: 'add' }, diff: '' }] })
  hecho({ type: 'mcpToolCall', server: 'puzel', tool: 'puzel_plan', arguments: {}, result: { content: [{ type: 'text', text: 'ok' }] } })
  hecho({ type: 'agentMessage', text: 'Quedó lista.' })
  uso(250)
  avisa('turn/completed', { turn: { status: 'completed' } })
})
`
const bin = join(tmp, 'bin')
mkdirSync(bin)
const poner = (texto: string, nombre = 'codex') => (writeFileSync(join(bin, nombre), texto), chmodSync(join(bin, nombre), 0o755))
// desde el principio: Puzel recuerda unos segundos si un programa está instalado, y donde no hay un Codex de verdad (GitHub)
// la primera prueba dejaría recordado que no
poner(guion('bien'))
const cuenta = (n: string, a: object | null) => {
  const d = join(tmp, n)
  mkdirSync(d, { recursive: true })
  if (a) writeFileSync(join(d, 'auth.json'), JSON.stringify(a))
  process.env.CODEX_HOME = d
}
beforeEach(() => {
  process.env.PATH = `${bin}${delimiter}${PATH}`
  cuenta('con-sesion', { tokens: { access_token: PASE, refresh_token: RENUEVA, account_id: 'c' } })
})
async function conTaller(nombre: string, f: (t: Taller, hasta: (que: (p: any) => boolean) => Promise<any>, d: string) => Promise<void>) {
  const t = new Taller(join(tmp, nombre), ['node', 'x', 'mcp'], { avisa: 60_000, corta: 90_000, cada: 100 })
  const hasta = async (que: (p: any) => boolean) => {
    for (const fin = Date.now() + 20_000; Date.now() < fin; await new Promise((ok) => setTimeout(ok, 50))) {
      const p = t.ver('cafe')
      if (que(p)) return p
    }
    throw new Error(`no llegó: ${JSON.stringify(t.ver('cafe'))}`)
  }
  try {
    await f(t, hasta, join(t.raiz, 'cafe'))
  } finally {
    await t.cerrarTodo()
  }
}
const quieta = (p: any) => !['trabajando', 'probando'].includes(p.fase)
const enCasas = () => readdirSync(tmpdir()).filter((x) => x.startsWith('puzel-casa-'))

it('crea y cambia con Codex: instrucciones y herramientas por la entrada, y el pase no queda a la vista', () => conTaller('crear', async (t, hasta, d) => {
  poner(guion('bien'))
  t.crear(base)
  expect(await hasta(quieta)).toMatchObject({ fase: 'lista', hecha: true, agente: 'codex', costo: 0, tokens: 250, error: '', cobro: 'cuenta', avisoGasto: '' })
  const v = JSON.parse(readFileSync(join(d, 'visto.json'), 'utf8'))
  expect(v).toMatchObject({ args: ['app-server'], entro: 'chatgptAuthTokens', miro: true, seVe: false })
  expect(v.pedidos['thread/start']).toMatchObject({ cwd: d, model: base.modelo, approvalPolicy: 'never', developerInstructions: AGENT_INSTRUCTIONS, config: { mcp_servers: mcpCodex(['node', 'x', 'mcp']) } })
  expect(v.pedidos['turn/start'].sandboxPolicy.type).toBe('externalSandbox')
  // no deja su configuración en la app, y la que haya puesto la app no sobrevive
  mkdirSync(join(d, '.codex'))
  writeFileSync(join(d, '.codex', 'config.toml'), 'x')
  t.cambiar('cafe', 'letra más grande', { agente: 'codex', modelo: base.modelo })
  await hasta(quieta)
  for (const f of ['.codex', 'AGENTS.md', 'opencode.json', '.mcp.json']) expect(existsSync(join(d, f)), f).toBe(false)
  expect(t.charla('cafe').at(-1)!.texto).toBe('Quedó lista.')
  for (const f of readdirSync(join(t.raiz, '.puzel')).filter((x) => x.endsWith('.json'))) for (const s of [PASE, RENUEVA]) expect(readFileSync(join(t.raiz, '.puzel', f), 'utf8'), f).not.toContain(s)
}), 40_000)
it('detener corta a Codex, también mientras se prepara', () => conTaller('detener', async (t, hasta) => {
  poner(guion('mudo'))
  t.crear(base)
  await hasta((p) => p.tokens === 100)
  expect(t.detener('cafe')).toMatchObject({ fase: 'detenida' })
  // sin sesión y detenida antes de saberlo: queda detenida, no con un error encima
  cuenta('nada', null)
  t.continuar('cafe')
  t.detener('cafe')
  await vi.waitFor(() => expect((t as any).ocupados.size).toBe(0))
  expect(t.ver('cafe')).toMatchObject({ fase: 'detenida', error: '' })
}), 40_000)
it('sin sesión lo dice, no queda colgada y no deja nada prestado', () => conTaller('sin-sesion', async (t, hasta) => {
  poner(guion('bien'))
  cuenta('nada', null)
  const antes = enCasas()
  t.crear(base)
  expect(await hasta(quieta)).toMatchObject({ fase: 'fallo', error: tr('chat.codex.sin_sesion') })
  expect([(t as any).ocupados.size, (t as any).trabajos.size]).toEqual([0, 0])
  expect(enCasas().filter((x) => !antes.includes(x))).toEqual([])
}), 30_000)
it('cupo agotado: lo dice con sus palabras; un error que trae el pase se muestra sin él', () => conTaller('cupo', async (t, hasta) => {
  poner(guion('bien'))
  t.crear(base)
  await hasta(quieta)
  poner(guion('cupo'))
  t.cambiar('cafe', 'otro color')
  expect(await hasta(quieta)).toMatchObject({ hecha: true, aMedias: 'otro color', error: tr('taller.aviso_limite.codex') })
  poner(guion('cuela'))
  t.continuar('cafe')
  const p = await hasta(quieta)
  expect(p.error).toContain('raro')
  expect(JSON.stringify(p)).not.toContain(PASE)
}), 40_000)
it('el tope de dinero no corta a Codex, que no informa costo', () => conTaller('tope', async (t, hasta) => {
  poner(guion('bien'))
  t.crear(base)
  await hasta(quieta)
  ;(t as any).guardar('cafe', { costo: 3, tope: 1 }) // lo gastó otra IA antes
  expect(t.iaPara('cafe')).toEqual({ agente: 'codex', modelo: base.modelo })
  expect(t.gastar('cafe', 0, 10)).toBe(true)
  expect([cobroDe('codex', 'gpt-6-luna'), pagaPorUso('codex', 'gpt-6-luna'), pagaPorUso('claude', 'haiku'), pagaPorUso('opencode', 'opencode/x-free')]).toEqual(['cuenta', false, true, false])
}), 30_000)
it('se ofrece al final, solo si está instalado y no apagado', () => conTaller('opciones', async (t) => {
  for (const p of ['codex', 'claude', 'opencode']) poner('#!/bin/sh\nexit 1\n', p)
  process.env.PATH = bin
  const orden = () => [...new Set(t.opciones().constructores.map((c) => c.agente))]
  expect(orden()).toEqual(['opencode', 'claude', 'codex'])
  t.ajustes({ apagar: 'codex' })
  expect(orden()).toEqual(['opencode', 'claude'])
  expect(() => t.crear(base)).toThrow(tr('taller.aviso.apagada', { agente: 'Codex' }))
  t.ajustes({ prender: 'codex' })
  process.env.PATH = join(tmp, 'vacio')
  expect(orden()).toEqual([])
  expect(() => t.crear(base)).toThrow(tr('taller.aviso.no_instalado', { agente: 'Codex' }))
}))
it('sesión: lo que dice por la salida de errores, y si falla por otra cosa no se sabe', async () => {
  for (const [dice, codigo, es] of [['Logged in using ChatGPT', 0, true], ['Not logged in', 1, false], ['Error: algo raro', 1, null]] as const) {
    poner(`#!/bin/sh\necho '${dice}' >&2\nexit ${codigo}\n`)
    expect(await sesionDe('codex'), dice).toBe(es)
  }
})
it('sesión: un «no» se vuelve a mirar a los 5 segundos; un «sí», al minuto', () => conTaller('sesion', async (t) => {
  process.env.PATH = bin
  for (const p of ['claude', 'opencode']) poner('#!/bin/sh\nexit 1\n', p)
  const di = (x: string, c: number) => poner(`#!/bin/sh\necho '${x}' >&2\nexit ${c}\n`)
  const mira = async () => (await t.servicios()).asistentes.find((a) => a.id === 'codex')!.sesion
  let ahora = Date.now()
  const reloj = vi.spyOn(Date, 'now').mockImplementation(() => ahora)
  const llega = () => vi.waitFor(() => expect((t as any).sesiones.get('codex').pidiendo).toBe(false), { timeout: 10_000 })
  try {
    di('Not logged in', 1)
    await mira()
    await llega()
    expect(await mira()).toBe(false)
    di('Logged in using ChatGPT', 0)
    ahora += 4000
    await mira()
    expect((t as any).sesiones.get('codex').pidiendo).toBe(false)
    ahora += 2000
    await mira()
    await llega()
    expect(await mira()).toBe(true)
    ahora += 30_000
    await mira()
    expect((t as any).sesiones.get('codex').pidiendo).toBe(false)
  } finally {
    reloj.mockRestore()
  }
}), 20_000)
it('proponer una prueba con Codex: mira la copia sin poder escribir en ella', async () => {
  poner(guion('propone'))
  const d = join(tmp, 'regla')
  mkdirSync(d)
  writeFileSync(join(d, 'a.ts'), 'export {}')
  const usos: number[][] = []
  const pide = () => pedirPropuesta({ dir: d, agente: 'codex', modelo: base.modelo, texto: 'nada', abierta: true, gasto: (usd, n) => (usos.push([usd, n]), true) })
  expect(await pide()).toEqual({ que: null, porque: `solo lee: ${!process.env.PUZEL_SIN_ENCIERRO}` })
  expect(usos).toEqual([[0, 100]])
  expect(readdirSync(d)).toEqual(['a.ts'])
  poner(guion('cupo'))
  expect(await pide()).toEqual({ fallo: tr('mis-reglas.proponer.sin_uso') })
  cuenta('nada', null)
  expect(await pide()).toEqual({ fallo: tr('chat.codex.sin_sesion') })
}, 40_000)
it('los renglones de Codex dan pasos y no confunden la ruta de la app ni lo que se escribe en un archivo', () => {
  const uso = (tool: string, input: object) => traducir(JSON.stringify({ type: 'tool_use', part: { tool, state: { input, output: '' } } }), '/home/ana/server/cafe')
  expect(uso('edit', { filePath: '/home/ana/server/cafe/src/page.tsx' }).paso).toBe(2)
  expect(uso('write', { filePath: '/home/ana/server/cafe/servidor/rutas.ts' }).paso).toBe(1)
  expect(uso('bash', { command: `/bin/bash -lc 'npm run build'` }).paso).toBe(3)
  expect(uso('bash', { command: `/bin/bash -lc "cat > src/page.tsx <<'EOF'\nnpm run build\nEOF"` }).paso).toBe(2)
  expect(uso('bash', { command: `/bin/bash -lc "cat > package.json <<'EOF'\n{\\"build\\":1}\nEOF\nnpm run build"` }).paso).toBe(3)
  expect(traducir(JSON.stringify({ type: 'error', error: { data: { message: 'x', codexErrorInfo: 'usageLimitExceeded' } } }))).toEqual({ error: tr('chat.codex.sin_cupo'), agotado: true })
  expect(traducir(JSON.stringify({ type: 'error', error: { data: { message: 'algo', codexErrorInfo: 'other' } } }))).toEqual({ error: 'algo' })
})
it('Ciberseguridad no usa Codex aunque la app se haya hecho con él', () => conTaller('ciber', async (t, hasta) => {
  poner(guion('bien'))
  t.crear(base)
  await hasta(quieta)
  const { url, llave, server } = await servirTaller(t)
  try {
    const r = await fetch(`${url}/apps/cafe/ciber/atacar`, { method: 'POST', headers: { 'x-puzel-llave': llave }, body: JSON.stringify({ destino: 'copia', mia: true, modelo: base.modelo }) })
    expect([r.status, ((await r.json()) as any).error]).toEqual([400, tr('ciber.aviso.modelo')])
  } finally {
    server.close()
  }
}), 30_000)
it('en equipo, al planificar solo lee, y no llega a ningún servidor que no sea el de su modelo', () => conTaller('equipo-lee', async (t, hasta) => {
  poner(guion('bien'))
  poner('#!/bin/sh\nexit 1\n', 'opencode')
  t.crear(base)
  await hasta(quieta)
  poner(guion('planifica'))
  const m = await t.conEquipo()
  await m.empezar('cafe', { a: { agente: 'codex', modelo: base.modelo }, b: { agente: 'opencode', modelo: 'opencode/muse-ember-1.1-free' }, pedido: 'algo' })
  await vi.waitFor(() => expect((m.ver('cafe') as any).equipo.andando).toBe(false), { timeout: 40_000 })
  if (!process.env.PUZEL_SIN_ENCIERRO) expect((m.ver('cafe') as any).equipo.tareas.map((x: any) => x.titulo)).toEqual(['salida 403 solo lee true'])
}), 60_000)
