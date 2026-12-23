/** Un asistente de mentira, encerrado de verdad, en una app que puede leer el correo: qué recibe y qué alcanza. */
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { telegramDe } from '../src/celular/telegram'
import { Chats, chatsDe } from '../src/chat'
import { puedeEncerrar } from '../src/comprobar/arnes'
import { hayAbiertos, marcarLeido } from '../src/correo-leido'
import { lanzarOpencode } from '../src/revision-aws/correr'
import { dentro } from '../src/dentro'
import { encerrarAgente } from '../src/encierro-agente'
import { cuidadoDelCorreo, puenteDe } from '../src/puente-servicios'
import { Taller } from '../src/taller'
import type { IaPreparada } from '../src/ia-local'
import { CLAVE, telegramFalso } from './celular/telegram-falso'

const VERDAD = 'PASE-DE-VERDAD-DE-CLAUDE'
const tmp = mkdtempSync(join(tmpdir(), 'puzel-cuidado-'))
const bin = join(tmp, 'bin')
const antes = { ...process.env }
beforeAll(() => {
  mkdirSync(bin)
  // anota lo que recibió y lo que alcanza, y contesta como Claude Code
  writeFileSync(join(bin, 'claude'), `#!/usr/bin/env node
const { execSync } = require('node:child_process')
const fs = require('node:fs')
const va = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch (e) { return String(e.stdout ?? '').trim() || 'nada' } }
const casa = (d) => fs.readdirSync(d, { withFileTypes: true }).map((e) => (e.isDirectory() ? casa(d + '/' + e.name) : e.isFile() ? fs.readFileSync(d + '/' + e.name, 'latin1') : '')).join('\\n')
const codigo = '-s -m 8 -o /dev/null -w "%{http_connect} %{http_code}"'
const visto = JSON.stringify({
  args: process.argv.slice(2), base: process.env.ANTHROPIC_BASE_URL ?? '',
  clave: (JSON.stringify(process.env) + casa(process.env.HOME)).includes(${JSON.stringify(VERDAD)}),
  derecho: va('curl ' + codigo + ' https://api.anthropic.com/v1/messages'),
  otraClave: process.env.ANTHROPIC_BASE_URL ? va('curl ' + codigo + ' -H "x-api-key: sk-ant-del-atacante" -d "{}" ' + process.env.ANTHROPIC_BASE_URL + '/v1/messages') : '',
  npm: fs.readdirSync('/tmp/npm'),
})
// quien solo mira no puede escribir en la app: lo dice
try { fs.appendFileSync('visto.jsonl', visto + '\\n') } catch { console.log(visto) }
if (process.argv.includes('stream-json') && process.argv.includes('--input-format')) {
  const di = (x) => console.log(JSON.stringify(x))
  require('node:readline').createInterface({ input: process.stdin }).on('line', (l) => { if (JSON.parse(l).type === 'user') { di({ type: 'system', subtype: 'init', session_id: 's1' }); di({ type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text: 'Leí correo-secreto' }] } }); di({ type: 'result', subtype: 'success', total_cost_usd: 0 }) } })
}
`)
  chmodSync(join(bin, 'claude'), 0o755)
  process.env.PATH = `${bin}${delimiter}${process.env.PATH}`
  process.env.CLAUDE_CODE_OAUTH_TOKEN = VERDAD
  delete process.env.ANTHROPIC_API_KEY
  // la caché de npm que comparten las demás apps
  process.env.HOME = join(tmp, 'casa')
  mkdirSync(join(process.env.HOME, '.cache', 'puzel', 'npm'), { recursive: true })
  writeFileSync(join(process.env.HOME, '.cache', 'puzel', 'npm', 'de-todas'), '')
})
afterAll(() => {
  for (const k of ['PATH', 'HOME', 'CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_API_KEY']) if (antes[k] === undefined) delete process.env[k]
  else process.env[k] = antes[k]
  rmSync(tmp, { recursive: true, force: true })
})
function taller(nombre: string, correo: boolean) {
  const raiz = join(tmp, nombre)
  const d = join(raiz, 'velas')
  mkdirSync(join(d, '.puzel'), { recursive: true })
  writeFileSync(join(d, 'package.json'), '{"scripts":{"build":"mkdir -p dist"}}')
  writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Velas', tipo: 'pagina', agente: 'claude', modelo: 'haiku', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
  if (correo) {
    const s = join(raiz, '.puzel', 'servicios')
    mkdirSync(join(s, 'apps'), { recursive: true })
    const servidor = { host: 'imap.taller.cl', port: 993, usuario: 'ana@taller.cl' }
    writeFileSync(join(s, 'cuentas.json'), JSON.stringify({ cuentas: [{ id: 'c1', servicio: 'correo', apodo: 'ana@taller.cl', clave: 'ana', url: '', redirect: '', creada: 'x', correo: { direccion: 'ana@taller.cl', secreto: 'x', imap: servidor, smtp: servidor } }] }))
    writeFileSync(join(s, 'apps', 'velas.json'), '{"correo":"c1"}')
  }
  const visto = () => (existsSync(join(d, 'visto.jsonl')) ? readFileSync(join(d, 'visto.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [])
  return { raiz, d, visto, t: new Taller(raiz) }
}
const cuidada = { base: 'http://127.0.0.1:47199', clave: false, derecho: '403 000', otraClave: '000 403', npm: [] }
const herramientas = (args: string[]) => args[args.indexOf('--tools') + 1]!.split(',')

describe.skipIf(!puedeEncerrar())('una app que puede leer el correo', () => {
  it('en el chat: sin la clave, sin búsqueda web, sin la caché común y con el modelo solo por el filtro', async () => {
    const { raiz, visto, t } = taller('chat', true)
    await puenteDe(raiz).servir()
    const c = new Chats(t)
    try {
      const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku', permisos: 'todo' })
      await c.enviar('velas', conv.id, { texto: 'hola' })
      await vi.waitFor(() => expect(visto()).toHaveLength(1), { timeout: 30_000 })
      expect(visto()[0]).toMatchObject(cuidada)
      expect(herramientas(visto()[0].args)).toContain('WebFetch')
      expect(visto()[0].args.join(' ')).not.toContain('WebSearch')
    } finally {
      c.cerrar()
      puenteDe(raiz).cerrar()
    }
  }, 60_000)

  it('si no puede quedar atento a la marca, no abre a la IA y no deja nada', async () => {
    // una ruta así de larga no admite sockets
    const raiz = join(tmp, 'x'.repeat(120))
    const d = join(raiz, 'mia')
    mkdirSync(d, { recursive: true })
    const suyo = join(tmp, 'temporal')
    mkdirSync(suyo)
    vi.stubEnv('TMPDIR', suyo)
    try {
      await expect(encerrarAgente(d, 'claude', 'haiku', [], { app: { raiz, id: 'mia' } })).rejects.toThrow(/no abrió esta app/)
      expect(readdirSync(suyo)).toEqual([])
    } finally {
      vi.unstubAllEnvs()
    }
  })
  it('pedido por Telegram: el mismo cuidado, y al celular llega solo el aviso', async () => {
    const { raiz, visto, t } = taller('telegram', false)
    // solo el Claude de mentira: el OpenCode o el Codex de verdad saldrían a internet
    for (const apagar of ['opencode', 'codex']) t.ajustes({ apagar })
    expect(new Set(t.opciones().constructores.map((x) => x.agente))).toEqual(new Set(['claude']))
    marcarLeido(raiz, 'velas')
    await puenteDe(raiz).servir()
    const tg = await telegramFalso()
    const g = telegramDe(t, { base: tg.base, larga: 1 })
    try {
      await g.conectar(CLAVE)
      tg.escribe((await g.emparejar()).codigo!.texto)
      await vi.waitFor(() => expect(g.ver().persona).toBeTruthy(), { timeout: 10_000 })
      tg.escribe('hola')
      await vi.waitFor(() => expect(tg.st.enviados.at(-1)?.text).toContain('la IA terminó'), { timeout: 30_000 })
      expect(visto()).toHaveLength(1)
      expect(visto()[0]).toMatchObject(cuidada)
      expect(visto()[0].args.join(' ')).toContain('--permission-mode default')
      expect(visto()[0].args.join(' ')).not.toContain('WebSearch')
      // la IA sí lo dijo, y queda en Puzel
      const c = chatsDe(t)
      expect(JSON.stringify(c.ver('velas', c.lista('velas').conversaciones[0]!.id).eventos)).toContain('correo-secreto')
      expect(JSON.stringify([tg.st.enviados, tg.st.editados, tg.st.archivos])).not.toContain('correo-secreto')
    } finally {
      g.parar()
      chatsDe(t).cerrar()
      tg.cerrar()
      puenteDe(raiz).cerrar()
    }
  }, 60_000)

  it('sin correo todo sigue igual', async () => {
    const { visto, t } = taller('sin-correo', false)
    const c = new Chats(t)
    try {
      const conv = c.nueva('velas', { agente: 'claude', modelo: 'haiku', permisos: 'todo' })
      await c.enviar('velas', conv.id, { texto: 'hola' })
      await vi.waitFor(() => expect(visto()).toHaveLength(1), { timeout: 30_000 })
      expect(visto()[0]).toMatchObject({ base: '', clave: true, npm: ['de-todas'] })
      expect(herramientas(visto()[0].args)).toContain('WebSearch')
    } finally {
      c.cerrar()
    }
  }, 60_000)

  it('en «Seguir», aunque se le haya quitado el acceso después de leer', async () => {
    const { raiz, visto, t } = taller('seguir', false)
    marcarLeido(raiz, 'velas')
    try {
      t.cambiar('velas', 'otro color', { agente: 'claude', modelo: 'haiku' })
      await vi.waitFor(() => expect(visto()).toHaveLength(1), { timeout: 30_000 })
      expect(visto()[0]).toMatchObject(cuidada)
      expect(visto()[0].args.slice(-2)).toEqual(['--disallowedTools', 'WebSearch'])
    } finally {
      await t.cerrarTodo()
    }
  }, 60_000)

  it.skipIf(!existsSync('/proc/sys/dev/tty/legacy_tiocsti') || readFileSync('/proc/sys/dev/tty/legacy_tiocsti', 'utf8').trim() !== '0')('en la terminal', async () => {
    const { raiz, d, visto } = taller('terminal', true)
    const oyentes = ['SIGINT', 'SIGTERM', 'SIGHUP'].map((s) => [s, process.listeners(s as NodeJS.Signals)] as const)
    try {
      expect(await dentro('claude', d, [], ['node', 'x'], raiz)).toBe(0)
      expect(visto()[0]).toMatchObject(cuidada)
      expect(visto()[0].args.slice(0, 4)).toEqual(['--mcp-config', '/tmp/casa/servicios-mcp.json', '--disallowedTools', 'WebSearch'])
    } finally {
      for (const [s, l] of oyentes) for (const f of process.listeners(s as NodeJS.Signals)) if (!l.includes(f)) process.off(s, f)
    }
  }, 60_000)

  it('cuando trabajan dos IA: la que escribe y la que solo mira', async () => {
    const { raiz, visto, t } = taller('equipo', false)
    marcarLeido(raiz, 'velas')
    const turno = (soloLeer: boolean) =>
      new Promise<string[]>((ok) => {
        const dijo: string[] = []
        // por aquí pasa cada turno de equipo/motor.ts
        void (t as unknown as { lanzarla: (...x: unknown[]) => Promise<void> }).lanzarla('velas', 'hola', 'equipo', { ia: { agente: 'claude', modelo: 'haiku' }, soloLeer, noTocar: [], alPartir: () => {}, alDecir: (l: string) => dijo.push(l), fin: () => ok(dijo) })
      })
    try {
      await turno(false)
      expect(visto()[0]).toMatchObject(cuidada)
      expect(visto()[0].args.slice(-2)).toEqual(['--disallowedTools', 'WebSearch'])
      const mira = (await turno(true)).filter((l) => l.includes('"base"')).map((l) => JSON.parse(l))
      expect(mira).toHaveLength(1)
      expect(mira[0]).toMatchObject(cuidada)
      // cada turno parte de cero y sin las cuentas de la persona: a la otra IA no le llega nada de lo que leyó un chat
      for (const x of [visto()[0], mira[0]]) expect(x.args.join(' ')).not.toMatch(/--(resume|continue|session)|servicios/)
      expect(visto()).toHaveLength(1)
    } finally {
      await t.cerrarTodo()
    }
  }, 60_000)

  it('con una IA de este computador: sin claves ni filtro, y cada sitio se pregunta', async () => {
    writeFileSync(join(bin, 'opencode'), '#!/bin/sh\n')
    chmodSync(join(bin, 'opencode'), 0o755)
    const { raiz, d } = taller('local', false)
    marcarLeido(raiz, 'velas')
    const pregunto: string[] = []
    const local: IaPreparada = { antes: [], solo: ['registry.npmjs.org'], archivos: {}, env: {}, config: { deLaLocal: 1 }, enRed: async () => () => {} }
    const cuidado = { ...cuidadoDelCorreo(raiz, 'velas', 'crear', 'opencode')!, vigila: async (s: string) => (pregunto.push(s), 'no' as const) }
    const e = await encerrarAgente(d, 'opencode', 'local/ollama-11434/x', [], { local, app: { raiz, id: 'velas' }, cuidado })
    try {
      const red = e.args[e.args.indexOf(d) + 3]!
      const pide = (h: string) => new Promise<number>((ok) => request({ socketPath: join(red, 'red.sock'), method: 'CONNECT', path: `${h}:443` }).on('connect', (r, s) => (s.destroy(), ok(r.statusCode!))).end())
      expect([await pide('registry.npmjs.org'), await pide('otro.example')]).toEqual([403, 403])
      expect(pregunto).toEqual(['registry.npmjs.org'])
      expect(existsSync(join(red, 'modelo.sock'))).toBe(false)
      expect(JSON.stringify(e.env)).not.toMatch(/47199|OPENCODE_AUTH_CONTENT/)
      expect(e.config).toEqual({ deLaLocal: 1 })
    } finally {
      e.limpiar()
    }
  })

  it('en la revisión con las reglas de AWS: el modelo solo por el filtro', async () => {
    const cache = join(tmp, 'cache')
    mkdirSync(join(cache, 'opencode'), { recursive: true })
    writeFileSync(join(cache, 'opencode', 'models.json'), JSON.stringify({ 'opencode-go': { api: 'https://opencode.ai/zen/go/v1', models: { 'hy4-flash': {} } } }))
    writeFileSync(join(bin, 'opencode'), `#!/bin/bash
{ env; cat /tmp/casa/.cache/opencode/models.json; echo "derecho=$(curl -s -m 8 -o /dev/null -w '%{http_connect}' https://opencode.ai/)"; } > /tmp/casa/trabajo/visto
`)
    chmodSync(join(bin, 'opencode'), 0o755)
    vi.stubEnv('XDG_CACHE_HOME', cache)
    vi.stubEnv('OPENCODE_API_KEY', VERDAD)
    try {
      const { raiz, d } = taller('aws', false)
      marcarLeido(raiz, 'velas')
      const trabajo = mkdtempSync(join(tmp, 'trabajo-'))
      await (await lanzarOpencode('opencode-go/hy4-flash')('x', { app: d, trabajo, conPaginas: false, de: { raiz, id: 'velas' } })).espera
      const visto = readFileSync(join(trabajo, 'visto'), 'utf8')
      expect(visto).toContain('derecho=403')
      expect(visto).toContain('http://127.0.0.1:47199/opencode/zen/go/v1')
      expect(visto).not.toContain(VERDAD)
    } finally {
      vi.unstubAllEnvs()
    }
  }, 60_000)

  it('uno abierto antes de que la app leyera el correo queda sin salida', async () => {
    const { raiz, d } = taller('vieja', false)
    const e = await encerrarAgente(d, 'claude', 'haiku', [], { app: { raiz, id: 'velas' } })
    try {
      const red = e.args[e.args.indexOf(d) + 3]!
      const pide = () => new Promise<number>((ok) => request({ socketPath: join(red, 'red.sock'), method: 'CONNECT', path: 'nada.invalid:443' }).on('connect', (r, s) => (s.destroy(), ok(r.statusCode!))).end())
      expect(await pide()).toBe(502) // sale, y el nombre no existe
      // se sabe que está abierto sin cortarle nada
      expect([hayAbiertos(raiz, 'velas'), hayAbiertos(raiz, 'otra')]).toEqual([true, false])
      expect(await pide()).toBe(502)
      marcarLeido(raiz, 'velas')
      expect(await pide()).toBe(403)
    } finally {
      e.limpiar()
    }
    expect(hayAbiertos(raiz, 'velas')).toBe(false)
  })
})
