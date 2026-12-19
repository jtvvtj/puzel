import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { puedeEncerrar } from '../src/comprobar/arnes'
import { CLAUDE_VENCIDA, credencial, encerrarAgente } from '../src/encierro-agente'
import { TGH_ROOT } from '../src/paths'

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
    expect(() => credencial('claude', 'haiku', { CLAUDE_CONFIG_DIR: conf })).toThrow(CLAUDE_VENCIDA)
  })
})

describe.skipIf(!puedeEncerrar())('encierro del asistente', () => {
  it('no ve los archivos de la persona, no escribe fuera y Puzel funciona adentro', () => {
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
v git "ls ${TGH_ROOT}/.git"
v procesos "ps -e | grep -q vitest"
v escribe_app "echo hola > ${app}/hecho.txt"
v escribe_puzel "touch ${TGH_ROOT}/packages/puzel/malo"
v escribe_programa "echo x >> $0"
v reabre "mount -o remount,bind,rw ${TGH_ROOT}/packages"
v destapa "umount ${homedir()}"
v destapa_anidado "unshare -Urm umount ${homedir()}"
v reabre_anidado "unshare -Urm mount -o remount,bind,rw ${TGH_ROOT}/packages"
v puzel "node ${TGH_ROOT}/packages/puzel/bin/puzel.mjs --help"
v encierra_adentro "unshare -Urmpi --fork --kill-child --mount-proc -n ${TGH_ROOT}/packages/puzel/comprobar/encierro.sh ${app} $(dirname $(dirname $(command -v node))) - $(id -u) $(id -g) node -e 1"
} > ${app}/resultado.txt
`,
    )
    chmodSync(join(bin, 'opencode'), 0o755)
    process.env.PATH = `${bin}:${antes.PATH}`
    process.env.SECRETO_AJENO = 'NO-DEBE-PASAR'
    const e = encerrarAgente(app, 'opencode', 'opencode-go/hy4-flash', [])
    const casa = e.args[6]!
    const r = spawnSync(e.cmd, e.args, { env: e.env, encoding: 'utf8', timeout: 60_000 })
    delete process.env.SECRETO_AJENO
    e.limpiar()
    expect([r.status, r.stderr]).toEqual([0, ''])
    expect(Object.fromEntries(readFileSync(join(app, 'resultado.txt'), 'utf8').trim().split('\n').map((l) => l.split(' ')))).toEqual({
      espia: 'no', otras_claves: 'no', su_clave: 'si', clave_ajena: 'no', entorno: 'no', windows: 'no', docker: 'no', git: 'no', procesos: 'no',
      escribe_app: 'si', escribe_puzel: 'no', escribe_programa: 'no', reabre: 'no', destapa: 'no', destapa_anidado: 'no', reabre_anidado: 'no',
      puzel: 'si', encierra_adentro: 'si',
    })
    expect(existsSync(casa)).toBe(false)
  }, 90_000)
})
