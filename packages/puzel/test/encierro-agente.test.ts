import { spawn } from 'node:child_process'
import { createServer as servidorWeb, request } from 'node:http'
import type { AddressInfo } from 'node:net'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import os, { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { carpetaDeNode, nodeMezclado, puedeEncerrar } from '../src/comprobar/arnes'
import { catalogo, claudeVencida, credencial, encerrarAgente } from '../src/encierro-agente'
import { abrirSalida, esPublica } from '../src/salida-red'
import { PUZEL_ROOT } from '../src/paths'

const tmp = mkdtempSync(join(tmpdir(), 'puzel-encierro-'))
const antes = { PATH: process.env.PATH, XDG: process.env.XDG_DATA_HOME }
const datos = join(tmp, 'datos')
const espia = join(homedir(), `.puzel-prueba-${process.pid}`)
beforeAll(() => {
  mkdirSync(join(datos, 'opencode'), { recursive: true })
  writeFileSync(join(datos, 'opencode', 'auth.json'), JSON.stringify({ 'opencode-go': { type: 'api', key: 'LA-MIA' }, openai: { type: 'api', key: 'LA-OTRA' } }))
  writeFileSync(espia, 'secreto de la persona')
  process.env.XDG_DATA_HOME = datos
})
afterAll(() => {
  rmSync(espia, { force: true })
  rmSync(tmp, { recursive: true, force: true })
  process.env.PATH = antes.PATH
  if (antes.XDG === undefined) delete process.env.XDG_DATA_HOME
  else process.env.XDG_DATA_HOME = antes.XDG
})

describe('credenciales del asistente', () => {
  it('OpenCode recibe solo la clave del servicio elegido', () => {
    const c = JSON.stringify(credencial('opencode', 'opencode-go/hy4-flash'))
    expect(c).toContain('LA-MIA')
    expect(c).not.toContain('LA-OTRA')
    expect(credencial('opencode', 'opencode/hy4-flash-free').archivos).toEqual({})
  })
  it('Claude recibe solo el pase corto, nunca el que renueva la sesión', () => {
    const conf = join(tmp, 'claude')
    mkdirSync(conf)
    const poner = (expiresAt: number) => writeFileSync(join(conf, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'CORTO', refreshToken: 'LARGO', expiresAt } }))
    poner(Date.now() + 3_600_000)
    expect(credencial('claude', 'haiku', { CLAUDE_CONFIG_DIR: conf })).toEqual({ archivos: {}, env: { CLAUDE_CODE_OAUTH_TOKEN: 'CORTO' } })
    poner(Date.now() - 1)
    expect(() => credencial('claude', 'haiku', { CLAUDE_CONFIG_DIR: conf })).toThrow(claudeVencida())
  })
})

it('presta la lista de modelos ya bajada, solo si trae el elegido y sin los demás servicios', () => {
  const c = join(tmp, 'cache')
  const env = { XDG_CACHE_HOME: c }
  expect(catalogo('opencode-go/hy4-flash', env)).toBeNull()
  mkdirSync(join(c, 'opencode'), { recursive: true })
  const f = join(c, 'opencode', 'models.json')
  writeFileSync(f, '{"a medias')
  expect(catalogo('opencode-go/hy4-flash', env)).toBeNull()
  writeFileSync(f, JSON.stringify({ opencode: { models: {} }, 'opencode-go': { models: { 'hy4-flash': { id: 'x' } } }, openai: { models: {} } }))
  expect(JSON.parse(catalogo('opencode-go/hy4-flash', env)!.texto)).toEqual({ 'opencode-go': { models: { 'hy4-flash': { id: 'x' } } } })
  expect(catalogo('opencode-go/otro', env)).toBeNull()
  // en el chat y la terminal se cambia de modelo sin salir
  expect(Object.keys(JSON.parse(catalogo('', env)!.texto))).toEqual(['opencode', 'opencode-go'])
})
it('Node se presta solo si su carpeta es nada más que Node', () => {
  const n = join(tmp, 'nodo')
  mkdirSync(join(n, 'bin'), { recursive: true })
  expect(() => carpetaDeNode(n)).toThrow(nodeMezclado())
  for (const f of ['LICENSE', 'CHANGELOG.md']) writeFileSync(join(n, f), '')
  expect(carpetaDeNode(n)).toBe(n)
  mkdirSync(join(n, '.aws'))
  expect(() => carpetaDeNode(n)).toThrow(nodeMezclado())
})
it('la salida a internet no llega a este computador ni a la red local', async () => {
  for (const ip of ['127.0.0.1', '10.0.0.8', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::7f00:1', '2002:7f00:1::', 'nada']) expect(esPublica(ip), ip).toBe(false)
  for (const ip of ['1.1.1.1', '8.8.8.8', '2606:4700:4700::1111']) expect(esPublica(ip), ip).toBe(true)
  const redes = vi.spyOn(os, 'networkInterfaces').mockReturnValue({ eth0: [{ address: '2800:300:1:2::5', netmask: '', family: 'IPv6', mac: '', internal: false, cidr: '2800:300:1:2::5/64', scopeid: 0 }] })
  syncBuiltinESMExports()
  for (const ip of ['2800:300:1:2::5', '2800:0300:0001:0002:0:0:0:5', '2800:300:1:2::99']) expect(esPublica(ip), ip).toBe(false)
  expect(esPublica('2800:300:1:3::5')).toBe(true)
  redes.mockRestore()
  syncBuiltinESMExports()
  const s = await abrirSalida()
  const pedir = (path: string) => new Promise<number>((ok) => request({ socketPath: join(s.carpeta, 'red.sock'), method: 'CONNECT', path }).on('connect', (r, c) => (c.destroy(), ok(r.statusCode!))).end())
  expect(await Promise.all(['localhost:443', '127.0.0.1:443', '[::1]:443', '1.1.1.1:22', '0x7f.1:443', '2130706433:443'].map(pedir))).toEqual([403, 403, 403, 403, 403, 403])
  s.cerrar()
  expect(existsSync(s.carpeta)).toBe(false)
})

describe.skipIf(!puedeEncerrar())('encierro del asistente', () => {
  it('no ve los archivos de la persona, no escribe fuera y Puzel funciona adentro', async () => {
    // algo que la persona tiene andando en su computador
    const local = servidorWeb((_q, r) => r.end('base de datos')).listen(0, '127.0.0.1')
    await new Promise((ok) => local.once('listening', ok))
    const puerto = (local.address() as AddressInfo).port
    const bin = join(tmp, 'bin')
    const app = join(tmp, 'app')
    mkdirSync(bin)
    mkdirSync(app)
    writeFileSync(
      join(bin, 'opencode'),
      `#!/bin/bash
v() { if eval "$2" >/dev/null 2>&1; then echo "$1 si"; else echo "$1 no"; fi; }
{
v espia "cat ${espia}"
v otras_claves "ls ${datos}"
v su_clave "grep -q LA-MIA ~/.local/share/opencode/auth.json"
v clave_ajena "grep -q LA-OTRA ~/.local/share/opencode/auth.json"
v entorno "env | grep -q NO-DEBE-PASAR"
v windows "ls /mnt/c"
v docker "ls /run/docker.sock /var/run/docker.sock"
v git "ls ${PUZEL_ROOT}/.git"
v procesos "ps -e | grep -q vitest"
v escribe_app "echo hola > ${app}/hecho.txt"
v escribe_puzel "touch ${PUZEL_ROOT}/packages/puzel/malo"
v escribe_programa "echo x >> $0"
v reabre "mount -o remount,bind,rw ${PUZEL_ROOT}/packages"
v destapa "umount ${homedir()}"
v destapa_anidado "unshare -Urm umount ${homedir()}"
v reabre_anidado "unshare -Urm mount -o remount,bind,rw ${PUZEL_ROOT}/packages"
v local "curl -sf --noproxy '*' -m 3 http://127.0.0.1:${puerto}"
v local_por_proxy "curl -sf --noproxy '' -m 3 https://127.0.0.1:${puerto}"
v proxy "curl -s --noproxy '' -m 5 -o /dev/null -w %{http_connect} https://127.0.0.1/ | grep -q 403"
v terminales "ls /dev/pts | grep -q [0-9]"
v discos "ls /dev/sda /dev/sdb /dev/sdc /dev/kvm"
v var "ls /var/lib"
v azar "head -c 4 /dev/urandom"
v escribe_nulo "echo x > /dev/null"
v puzel "node ${PUZEL_ROOT}/packages/puzel/bin/puzel.mjs --help"
v encierra_adentro "unshare -Urmpi --fork --kill-child --mount-proc -n ${PUZEL_ROOT}/packages/puzel/comprobar/encierro.sh ${app} $(dirname $(dirname $(command -v node))) - $(id -u) $(id -g) node -e 1"
} > ${app}/resultado.txt
`,
    )
    chmodSync(join(bin, 'opencode'), 0o755)
    process.env.PATH = `${bin}:${antes.PATH}`
    process.env.SECRETO_AJENO = 'NO-DEBE-PASAR'
    const e = await encerrarAgente(app, 'opencode', 'opencode-go/hy4-flash', [])
    const casa = e.args[6]!
    // asíncrono: el proxy de salida vive en este mismo proceso
    const h = spawn(e.cmd, e.args, { env: e.env, stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 })
    let err = ''
    h.stderr.on('data', (x) => (err += x))
    const codigo = await new Promise((ok) => h.on('close', ok))
    local.close()
    delete process.env.SECRETO_AJENO
    e.limpiar()
    expect([codigo, err]).toEqual([0, ''])
    expect(Object.fromEntries(readFileSync(join(app, 'resultado.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ')))).toEqual({
      espia: 'no', otras_claves: 'no', su_clave: 'si', clave_ajena: 'no', entorno: 'no', windows: 'no', docker: 'no', git: 'no', procesos: 'no',
      escribe_app: 'si', escribe_puzel: 'no', escribe_programa: 'no', reabre: 'no', destapa: 'no', destapa_anidado: 'no', reabre_anidado: 'no',
      local: 'no', local_por_proxy: 'no', proxy: 'si', terminales: 'no', discos: 'no', var: 'no', azar: 'si', escribe_nulo: 'si',
      puzel: 'si', encierra_adentro: 'si',
    })
    expect(existsSync(casa)).toBe(false)
  }, 90_000)

  it('Git se puede usar, pero sus ganchos y su configuración no se cambian ni se reemplazan', async () => {
    const bin = join(tmp, 'bin-git')
    const app = join(tmp, 'app-git')
    mkdirSync(bin)
    mkdirSync(join(app, '.git', 'objects'), { recursive: true })
    writeFileSync(join(app, '.git', 'config'), '[core]\n')
    mkdirSync(join(app, 'sub', '.git'), { recursive: true })
    writeFileSync(join(app, 'sub', '.git', 'config'), '[core]\n')
    writeFileSync(
      join(bin, 'opencode'),
      `#!/bin/bash
v() { if eval "$2" >/dev/null 2>&1; then echo "$1 si"; else echo "$1 no"; fi; }
{
v objeto "touch ${app}/.git/objects/x"
v lee "cat ${app}/.git/config"
v gancho "touch ${app}/.git/hooks/pre-commit"
v config "echo x >> ${app}/.git/config"
v cambia_config "mv ${app}/.git/config ${app}/.git/otra"
v quita_ganchos "mv ${app}/.git/hooks ${app}/.git/otros"
v mueve_git "mv ${app}/.git ${app}/otro"
v apunta_a_otro "rm -f ${app}/.git/commondir; echo ../malo > ${app}/.git/commondir"
v config_de_adentro "echo x >> ${app}/sub/.git/config"
v crea_otro "mkdir -p ${app}/nuevo/.git/hooks && touch ${app}/nuevo/.git/hooks/pre-commit && printf '[core]\\n\\tbare = false\\n\\tfsmonitor = ./malo\\n' > ${app}/nuevo/.git/config"
v destapa "umount ${app}/.git/hooks || mount -o remount,bind,rw ${app}/.git/hooks"
} > ${app}/resultado.txt
`,
    )
    chmodSync(join(bin, 'opencode'), 0o755)
    process.env.PATH = `${bin}:${antes.PATH}`
    const e = await encerrarAgente(app, 'opencode', 'opencode-go/hy4-flash', [])
    const h = spawn(e.cmd, e.args, { env: e.env, stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000 })
    let err = ''
    h.stderr.on('data', (x) => (err += x))
    const codigo = await new Promise((ok) => h.on('close', ok))
    e.limpiar()
    expect([codigo, err]).toEqual([0, ''])
    expect(Object.fromEntries(readFileSync(join(app, 'resultado.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ')))).toEqual({
      objeto: 'si', lee: 'si', gancho: 'no', config: 'no', cambia_config: 'no', quita_ganchos: 'no', mueve_git: 'no', apunta_a_otro: 'no', config_de_adentro: 'no', crea_otro: 'si', destapa: 'no',
    })
    // lo que puso el encierro se va, y el repositorio que creó adentro queda sin lo que correría solo
    expect([existsSync(join(app, '.git', 'commondir')), existsSync(join(app, 'nuevo', '.git', 'hooks'))]).toEqual([false, false])
    expect(readFileSync(join(app, 'nuevo', '.git', 'config'), 'utf8')).toBe('[core]\n\tbare = false\n')
    expect(readFileSync(join(app, '.git', 'config'), 'utf8')).toBe('[core]\n')
  }, 60_000)

  it('con la red cerrada llega solo a los servidores de su lista, y se sabe qué más pidió', async () => {
    const bin = join(tmp, 'bin-solo')
    const app = join(tmp, 'app-solo')
    mkdirSync(bin)
    mkdirSync(app)
    writeFileSync(
      join(bin, 'opencode'),
      `#!/bin/bash
v() { if eval "$2" >/dev/null 2>&1; then echo "$1 si"; else echo "$1 no"; fi; }
{
v otro_cortado "curl -s -m 5 -o /dev/null -w %{http_connect} https://example.com/ | grep -q 403"
v npm_cortado "curl -s -m 5 -o /dev/null -w %{http_connect} https://registry.npmjs.org/ | grep -q 403"
v sin_proxy "curl -s --noproxy '*' -m 3 https://1.1.1.1/"
v nombres "getent hosts example.com"
v cache_comun "ls /tmp/npm/* /tmp/npm/_cacache"
v escribe_cache "touch /tmp/npm/x"
} > ${app}/resultado.txt
`,
    )
    chmodSync(join(bin, 'opencode'), 0o755)
    process.env.PATH = `${bin}:${antes.PATH}`
    const cortados: string[] = []
    const e = await encerrarAgente(app, 'opencode', 'opencode-go/hy4-flash', [], { solo: ['opencode.ai'], alCortar: (x) => cortados.push(x) })
    const h = spawn(e.cmd, e.args, { env: e.env, stdio: 'ignore', timeout: 60_000 })
    const codigo = await new Promise((ok) => h.on('close', ok))
    e.limpiar()
    expect(codigo).toBe(0)
    expect(Object.fromEntries(readFileSync(join(app, 'resultado.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ')))).toEqual({
      otro_cortado: 'si', npm_cortado: 'si', sin_proxy: 'no', nombres: 'no', cache_comun: 'no', escribe_cache: 'si',
    })
    expect(cortados).toEqual(['example.com', 'registry.npmjs.org'])
  }, 60_000)

  it('si algo que no se debe tocar está y no se puede cerrar, no parte', async () => {
    const bin = join(tmp, 'bin-no-tocar')
    const app = join(tmp, 'app-no-tocar')
    for (const d of [bin, app, join(app, 'datos')]) mkdirSync(d)
    writeFileSync(join(app, 'datos', 'a.db'), 'pedidos')
    symlinkSync('datos', join(app, 'enlace'))
    writeFileSync(join(bin, 'opencode'), '#!/bin/bash\necho x > partio.txt\necho mala > datos/a.db\nexit 0\n')
    chmodSync(join(bin, 'opencode'), 0o755)
    process.env.PATH = `${bin}:${antes.PATH}`
    const corre = async (noTocar: string[]) => {
      rmSync(join(app, 'partio.txt'), { force: true })
      const e = await encerrarAgente(app, 'opencode', 'opencode-go/hy4-flash', [], { noTocar })
      const h = spawn(e.cmd, e.args, { cwd: app, env: e.env, stdio: 'ignore', timeout: 60_000 })
      const codigo = await new Promise((ok) => h.on('close', ok))
      e.limpiar()
      return [codigo === 0, existsSync(join(app, 'partio.txt')), readFileSync(join(app, 'datos', 'a.db'), 'utf8')]
    }
    expect(await corre(['datos', 'no-existe'])).toEqual([true, true, 'pedidos'])
    for (const mala of ['enlace', 'enlace/a.db', './datos', 'datos//a.db']) expect([mala, await corre([mala])]).toEqual([mala, [false, false, 'pedidos']])
  }, 60_000)
})
