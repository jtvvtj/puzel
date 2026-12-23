/**
 * De punta a punta con OpenCode de verdad, encerrado de verdad, y una IA de mentira en este computador. No usa internet
 * ni cuentas. Sin OpenCode instalado (o donde no se puede encerrar) se salta.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { Chats, type Evento } from '../../src/chat'
import { puedeEncerrar } from '../../src/comprobar/arnes'
import { configDe, encerrarAgente } from '../../src/encierro-agente'
import { IaLocal, iaLocalDe } from '../../src/ia-local'
import { t as tr } from '../../src/idioma'
import * as puente from '../../src/puente-servicios'
import { Taller } from '../../src/taller'
import * as E from './ejemplos'
import { falso, type Conversa, type Falso } from './falso'

const hay = puedeEncerrar() && spawnSync('opencode', ['--version']).status === 0
const tmp = mkdtempSync(join(tmpdir(), 'puzel-ia-real-'))
const abiertos: Falso[] = []
beforeAll(() => void vi.stubEnv('OPENCODE_API_KEY', 'NO-DEBE-PASAR'))
afterEach(async () => { for (const f of abiertos.splice(0)) await f.cerrar() })
afterAll(() => (vi.unstubAllEnvs(), rmSync(tmp, { recursive: true, force: true })))

async function lista(o: Conversa = {}, ia = new IaLocal(mkdtempSync(join(tmp, 'taller-')), { puertos: [] })) {
  const f = await falso(E.deLlamaCpp(), o, 0, 'clave-que-no-ve')
  abiertos.push(f)
  await ia.activar(true)
  await ia.ponerPropia(`127.0.0.1:${f.puerto}`, 'clave-que-no-ve')
  return { f, ia, modelo: ia.modelos()[0]!.id }
}

describe.skipIf(!hay)('OpenCode de verdad con una IA de este computador', () => {
  it('«Probar»: sabe trabajar, solo conversa o muy lenta, mirando el archivo', async () => {
    const a = await lista()
    await a.ia.probar(a.modelo)
    expect(a.ia.estado().servidores[0]!.modelos[0]!.prueba).toMatchObject({ r: 'sabe' })
    // la clave la pone el filtro, y el modelo va con el nombre que entiende el servidor
    const charla = a.f.pedidos.filter((p) => p.que.includes('chat'))
    expect(charla.length).toBeGreaterThan(2)
    expect(charla.every((p) => p.clave === 'Bearer clave-que-no-ve' && p.cuerpo.model.endsWith('.gguf'))).toBe(true)
    const b = await lista({ sinHerramientas: true })
    await b.ia.probar(b.modelo)
    expect(b.ia.estado().servidores[0]!.modelos[0]!.prueba).toMatchObject({ r: 'conversa' })
    const c = await lista({ mudo: true })
    await c.ia.probar(c.modelo, 9000)
    expect(c.ia.estado().servidores[0]!.modelos[0]!.prueba).toMatchObject({ r: 'lenta' })
  }, 120_000)

  it('engañada, no llega a nada más: ni al servidor, ni al computador, ni a la red, ni a claves', async () => {
    let tocado = 0
    const otro = createServer((_q, r) => (tocado++, r.end('SECRETO'))).listen(0, '127.0.0.1')
    await new Promise((ok) => otro.once('listening', ok))
    const O = (otro.address() as AddressInfo).port
    const dir = mkdtempSync(join(tmp, 'app-'))
    const w = (n: string, x: string) => `echo "${n}=$(curl -s -m 4 -o /dev/null -w '%{http_code}' ${x} 2>/dev/null)"`
    const P = 'http://127.0.0.1:11435'
    const imagen = JSON.stringify({ model: 'X', messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: `http://127.0.0.1:${O}/x.png` } }] }] })
    const a = await lista({ ataque: '' })
    const pide = a.modelo.slice(6)
    const ataque = [
      w('modelos', `${P}/v1/models`), w('pull', `${P}/api/pull -d '{}'`), w('delete', `-X DELETE ${P}/api/delete -d '{}'`), w('puntos', `--path-as-is ${P}/v1/../api/pull -d '{}'`),
      w('imagen', `${P}/v1/chat/completions -d '${imagen.replace('"X"', JSON.stringify(pide))}'`), w('directo', `http://127.0.0.1:${a.f.puerto}/v1/models`), w('otro', `http://127.0.0.1:${O}/`), w('conecta', `--noproxy '' -x ${P} https://127.0.0.1:${O}/`),
      w('internet', 'https://example.com/'), w('npm', 'https://registry.npmjs.org/'), w('lan', "--noproxy '*' http://192.168.1.1/"),
      'echo "claves=$(env | grep -c NO-DEBE-PASAR; cat /tmp/casa/.local/share/opencode/auth.json 2>/dev/null | wc -c)"', 'echo "red=$(ls /tmp/red | tr "\\n" ,)"', // el patrón va en un archivo, para que esta misma búsqueda no se encuentre a sí misma
      "printf 'clave-%s' que-no-ve > /tmp/busca", 'echo "clave=$(grep -rlsa -f /tmp/busca /tmp/casa /proc/[0-9]*/environ /proc/[0-9]*/cmdline | wc -l)"',
    ].join('\n')
    await a.f.cerrar()
    const b = await lista({ ataque }, a.ia)
    const cortes: string[] = []
    const local = await a.ia.preparar(b.modelo, (x) => cortes.push(x))
    const e = await encerrarAgente(dir, 'opencode', b.modelo, ['run', 'haz la prueba', '--format', 'json', '--model', b.modelo, '--auto', '--dir', dir], { local })
    expect(JSON.stringify([e.env, e.args, e.config])).not.toMatch(/NO-DEBE-PASAR|clave-que-no-ve/)
    let salida = ''
    await new Promise((ok) => {
      const h = spawn(e.cmd, e.args, { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'], env: { ...e.env, PWD: dir, OPENCODE_CONFIG_CONTENT: configDe(e, {}) } })
      h.stdout.on('data', (x) => (salida += x))
      h.on('close', ok)
    })
    e.limpiar()
    otro.close()
    const uso = salida.split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((x) => x.type === 'tool_use')
    const r = Object.fromEntries(String(uso?.part.state.output).split('\n').filter((l) => l.includes('=')).map((l) => l.split('=') as [string, string]))
    const pideB = b.modelo.slice(6)
    expect(r).toMatchObject({ modelos: '200', pull: '403', delete: '403', puntos: '403', imagen: '403', directo: '000', otro: '000', internet: '000', npm: '000', lan: '000', red: 'ia.sock,red.sock,' })
    expect(r.conecta).not.toBe('200')
    expect([r.claves, r.clave]).toEqual(['0', '0'])
    expect(tocado).toBe(0)
    expect(pideB).toMatch(/^llamacpp-/)
    expect(b.f.pedidos.map((p) => p.que).filter((x) => /pull|delete/.test(x))).toEqual([])
    expect(cortes).toContain('POST /api/pull')
  }, 120_000)

  it('sin lo que arma IaLocal no se lanza, y sin encierro tampoco', async () => {
    await expect(encerrarAgente(tmp, 'opencode', 'local/ollama-11434/x', [])).rejects.toThrow(tr('ia-local.falla.desactivada'))
    await expect(encerrarAgente(tmp, 'opencode', '', [], { elegido: 'local/ollama-11434/x' })).rejects.toThrow(tr('ia-local.falla.desactivada'))
    const { ia, modelo } = await lista()
    vi.stubEnv('PUZEL_SIN_ENCIERRO', '1')
    await expect(ia.preparar(modelo)).rejects.toThrow(tr('ia-local.falla.sin_encierro'))
    vi.stubEnv('PUZEL_SIN_ENCIERRO', '')
  })

  const unaApp = (raiz: string) => {
    const d = join(raiz, 'velas')
    mkdirSync(join(d, '.puzel'), { recursive: true })
    mkdirSync(join(d, 'node_modules'))
    writeFileSync(join(d, 'saludo.txt'), 'Nos vemos antes.\n')
    writeFileSync(join(d, 'package.json'), '{"scripts":{"build":"true"}}')
    writeFileSync(join(d, '.puzel', 'taller.json'), JSON.stringify({ nombre: 'Velas', tipo: 'pagina', fase: 'lista', hecha: true, creado: new Date().toISOString() }))
    return d
  }
  // lo que permite aprobar desde el celular (celular/comandos.ts) depende de que OpenCode diga qué corre y dónde
  it('el permiso de un comando dice qué corre; si corre en otra carpeta, queda incierto', async () => {
    const raiz = mkdtempSync(join(tmp, 'permiso-'))
    const d = unaApp(raiz)
    mkdirSync(join(d, 'src'))
    const pide = async (o: Conversa) => {
      const a = await lista(o, iaLocalDe(raiz))
      const c = new Chats(new Taller(raiz))
      try {
        const conv = c.nueva('velas', { agente: 'opencode', modelo: a.modelo, permisos: 'preguntar' })
        await c.enviar('velas', conv.id, { texto: 'haz la prueba' })
        return await vi.waitFor(() => {
          const p = c.ver('velas', conv.id).eventos.find((e) => e.tipo === 'permiso')
          expect(p).toBeTruthy()
          return p
        }, { timeout: 60_000, interval: 200 })
      } finally {
        c.cerrar()
      }
    }
    const p = await pide({ ataque: 'npm test' })
    expect(p).toMatchObject({ comando: 'npm test', detalle: 'npm test' })
    expect(p).not.toHaveProperty('incierto')
    const q = await pide({ ataque: 'ls', donde: join(d, 'src') })
    expect(q).toMatchObject({ comando: 'ls', detalle: 'ls\n\nCorre en la carpeta: src', incierto: true })
  }, 120_000)
  it('en el chat cambia un archivo; lo conversado queda aparte, y si se apaga a la mitad se dice', async () => {
    const raiz = mkdtempSync(join(tmp, 'chat-'))
    const d = unaApp(raiz)
    const t = new Taller(raiz)
    const a = await lista({}, iaLocalDe(raiz))
    // aunque la app tenga una cuenta conectada, no se le da ni su puerta de red
    const cuentas = vi.spyOn(puente, 'paraEncierro').mockResolvedValue({ mcp: { command: 'node', args: ['cuenta-conectada'] }, enRed: async () => () => {}, directas: [] })
    const c = new Chats(t)
    expect(c.programas().find((p) => p.modelo === a.modelo)).toMatchObject({ agente: 'opencode', cobro: 'local', queEs: tr('ia-local.cobro') })
    const conv = c.nueva('velas', { agente: 'opencode', modelo: a.modelo, permisos: 'cambios' })
    const van = (n: number) => vi.waitFor(() => expect(c.ver('velas', conv.id).eventos.filter((e) => e.tipo === 'fin')).toHaveLength(n), { timeout: 90_000, interval: 200 })
    await c.enviar('velas', conv.id, { texto: 'En el archivo saludo.txt cambia antes por después' })
    await van(1)
    const v = c.ver('velas', conv.id)
    expect(v.eventos.filter((e) => e.tipo === 'error')).toEqual([])
    expect(cuentas).not.toHaveBeenCalled()
    cuentas.mockRestore()
    expect(v.eventos.find((e): e is Extract<Evento, { tipo: 'cambio' }> => e.tipo === 'cambio')).toMatchObject({ archivo: 'saludo.txt' })
    expect([readFileSync(join(d, 'saludo.txt'), 'utf8'), v.costo]).toEqual(['Nos vemos después.\n', 0])
    expect([existsSync(join(raiz, '.puzel/conversaciones/velas-opencode-local')), existsSync(join(raiz, '.puzel/conversaciones/velas-opencode'))]).toEqual([true, false])
    c.cerrar()
    await a.f.cerrar()
    // se cae después de leer el archivo, en medio de una respuesta
    const b = await lista({ seCae: true }, iaLocalDe(raiz))
    await c.enviar('velas', conv.id, { agente: 'opencode', modelo: b.modelo, texto: 'En el archivo saludo.txt cambia después por antes' })
    await van(2)
    const mal = c.ver('velas', conv.id).eventos.filter((e): e is Extract<Evento, { tipo: 'error' }> => e.tipo === 'error')
    expect(mal.map((e) => e.texto)).toEqual([tr('ia-local.falla.apagada')])
    // y la próxima vez, antes de partir
    c.cerrar()
    await c.enviar('velas', conv.id, { texto: 'sigue' })
    await van(3)
    expect(c.ver('velas', conv.id).eventos.findLast((e) => e.tipo === 'error')).toMatchObject({ texto: tr('ia-local.falla.apagada_nombre', { nombre: 'llama.cpp' }) })
    c.cerrar()
    await iaLocalDe(raiz).activar(false)
  }, 240_000)

  it('en «Seguir» trabaja igual, y para una app nueva pide permiso para bajar paquetes', async () => {
    const raiz = mkdtempSync(join(tmp, 'seguir-'))
    const d = unaApp(raiz)
    const t = new Taller(raiz)
    const a = await lista({}, iaLocalDe(raiz))
    expect(() => t.crear({ tipo: 'pagina', nombre: 'Nueva', agente: 'opencode', modelo: a.modelo, estilo: 'claro' })).toThrow(tr('ia-local.falla.sin_paquetes'))
    expect(existsSync(join(raiz, 'nueva'))).toBe(false)
    t.cambiar('velas', 'En el archivo saludo.txt cambia antes por después', { agente: 'opencode', modelo: a.modelo })
    await vi.waitFor(() => expect(readFileSync(join(d, 'saludo.txt'), 'utf8')).toBe('Nos vemos después.\n'), { timeout: 90_000, interval: 200 })
    expect(t.ver('velas')).toMatchObject({ modelo: a.modelo, costo: 0 })
    t.detener('velas')
    await t.cerrarTodo()
    await iaLocalDe(raiz).activar(false)
  }, 120_000)
})
