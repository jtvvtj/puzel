import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { copiarAGitHub, cuentas, nombreLibre } from '../src/copia'

const PATH = process.env.PATH
afterAll(() => void (process.env.PATH = PATH))
it('sube una copia privada, sin claves ni datos, y no pisa lo que no es suyo', () => {
  const t = mkdtempSync(join(tmpdir(), 'puzel-copia-'))
  const estado = join(t, 'repos')
  writeFileSync(estado, 'ana/ocupado PUBLIC\n')
  mkdirSync(join(t, 'bin'))
  // un GitHub de mentira
  writeFileSync(join(t, 'bin', 'gh'), `#!/bin/bash
case "$1 $2" in
  "auth status") echo "github.com
  ✓ Logged in to github.com account ana (x)
  - Active account: true
  ✓ Logged in to github.com account ana-2 (x)
  - Active account: false" ;;
  "auth token") echo "token-de-$6" ;;
  "repo view") l=$(grep "^$3 " ${estado}) || exit 1; echo "{\\"name\\":\\"x\\",\\"visibility\\":\\"\${l#* }\\",\\"defaultBranchRef\\":{\\"name\\":\\"\\"}}" ;;
  "repo create") [ "$4" = --public ] && v=PUBLIC || v=PRIVATE; echo "$3 $v" >> ${estado}; echo "$GH_TOKEN" > ${t}/usado ;;
esac
`)
  chmodSync(join(t, 'bin', 'gh'), 0o755)
  process.env.PATH = `${t}/bin:${PATH}`
  const remoto = join(t, 'remoto.git')
  spawnSync('git', ['init', '-q', '--bare', remoto])
  const d = join(t, 'apps', 'tienda')
  const pon = (f: string, x: string) => (mkdirSync(join(d, f, '..'), { recursive: true }), writeFileSync(join(d, f), x))
  pon('package.json', '{}')
  pon('src/page.tsx', 'uno')
  pon('.env', 'MP_ACCESS_TOKEN=secreto')
  pon('.env.ejemplo', 'MP_ACCESS_TOKEN=')
  pon('datos/app.db', 'clientela')
  pon('.puzel/estado.json', '{}')
  expect(cuentas()).toEqual([{ usuario: 'ana', activa: true }, { usuario: 'ana-2', activa: false }])
  expect(nombreLibre('Raíz & Compañía')).toBe('raiz-compania')
  const raiz = join(t, 'apps')
  const sube = (o: object = {}) => copiarAGitHub(raiz, 'tienda', { usuario: 'ana', nombre: 'Tienda', remoto, ...o })
  expect(() => sube({ usuario: 'otra' })).toThrow('no está conectada')
  expect(() => sube({ nombre: 'ocupado' })).toThrow('Ya tienes algo')
  pon('src/clave.ts', `const k = "${['sk', 'live', 'abcdefghij0123456789'].join('_')}"`) // inventada, y partida para que no parezca una de verdad
  expect(() => sube()).toThrow(/No subí nada: en la app hay una clave de Stripe/)
  pon('src/clave.ts', '')
  pon('.env.ejemplo', 'MP_ACCESS_TOKEN=una-clave-de-verdad')
  expect(() => sube()).toThrow(/parece una clave de verdad \(MP_ACCESS_TOKEN\)/)
  pon('.env.ejemplo', 'PORT=3000\nMP_ACCESS_TOKEN=\n')
  const c = sube()
  expect(c).toMatchObject({ repo: 'ana/tienda', publica: false, cuenta: 'ana' })
  expect(readFileSync(join(t, 'usado'), 'utf8').trim()).toBe('token-de-ana')
  const hay = () => spawnSync('git', ['--git-dir', remoto, 'ls-tree', '-r', '--name-only', 'main'], { encoding: 'utf8' }).stdout.trim().split('\n')
  expect(hay()).toEqual(['.env.ejemplo', 'package.json', 'src/clave.ts', 'src/page.tsx'])
  pon('src/page.tsx', 'dos')
  const c2 = sube({ antes: c })
  expect(spawnSync('git', ['--git-dir', remoto, 'rev-list', '--count', c2.commit], { encoding: 'utf8' }).stdout.trim()).toBe('2')
  // alguien la puso a la vista de todos: no se sube más sin decirlo
  writeFileSync(estado, 'ana/tienda PUBLIC\n')
  pon('src/page.tsx', 'tres')
  expect(() => sube({ antes: c2 })).toThrow('a la vista de todos')
})
