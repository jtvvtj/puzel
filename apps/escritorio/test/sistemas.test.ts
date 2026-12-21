import { describe, expect, it } from 'vitest'
import { compartible, IMAGENES, queHace, yamlMaquina } from '../src/maquina'
import { comandoMotor } from '../src/motor'
import { rutaParaLinux } from '../src/rutas'
import { archivoDe, enLinux, limaDe, sistema } from '../src/sistema'

const casa = '/Users/ana'
const lima = limaDe('/Applications/Puzel.app/Contents/Resources', casa)
const donde = { node: '/m/node/bin/node', puzel: '/m/packages/puzel/bin/puzel.mjs', studio: '/m/studio' }

describe('cada sistema corre el motor en su Linux', () => {
  it('reconoce el sistema', () => expect([sistema('win32'), sistema('linux'), sistema('darwin')]).toEqual(['windows', 'linux', 'mac']))
  it('Windows: por WSL, en la instalación anotada', () => {
    const [c, a] = comandoMotor({ ...donde, distro: 'Ubuntu' }, 'windows')
    expect(c).toBe('wsl.exe')
    expect(a.slice(0, 6)).toEqual(['-d', 'Ubuntu', '--cd', '~', '--exec', 'bash'])
  })
  it('Linux: directo, sin WSL', () => {
    const [c, a] = comandoMotor(donde, 'linux')
    expect(c).toBe('bash')
    expect(a).toEqual(['-lic', 'exec "$0" "$@"', 'env', donde.node, donde.puzel, 'escritorio', '--studio', donde.studio])
  })
  it('Mac: dentro de la máquina de Lima que viene con el programa', () => {
    const [c, a] = comandoMotor(donde, 'mac', lima)
    expect(c).toBe('/Applications/Puzel.app/Contents/Resources/lima/bin/limactl')
    expect(a.slice(0, 4)).toEqual(['shell', '--workdir', '/', 'puzel'])
    expect(a).toContain(donde.puzel)
    expect(() => enLinux('mac', ['true'])).toThrow()
  })
  it('las máquinas de Lima quedan en una ruta corta', () => expect(lima.home).toBe('/Users/ana/.puzel-maquina'))
})

describe('carpetas elegidas', () => {
  it('Windows las traduce a WSL', () => {
    expect(rutaParaLinux('windows', 'C:\\Users\\ana\\app', '')).toBe('/mnt/c/Users/ana/app')
    expect(rutaParaLinux('windows', '\\\\wsl.localhost\\Ubuntu\\home\\ana', '')).toBe('/home/ana')
  })
  it('Linux las deja iguales', () => {
    expect(rutaParaLinux('linux', '/home/ana/app', '/home/ana')).toBe('/home/ana/app')
    expect(rutaParaLinux('linux', 'relativa', '/home/ana')).toBeNull()
    expect(rutaParaLinux('linux', '/home/ana/../x', '/home/ana')).toBeNull()
  })
  it('Mac solo acepta lo que está dentro de la carpeta personal', () => {
    expect(rutaParaLinux('mac', '/Users/ana/app', casa)).toBe('/Users/ana/app')
    expect(rutaParaLinux('mac', '/Volumes/x', casa)).toBeNull()
  })
})

describe('la máquina del Mac', () => {
  it('nunca comparte la carpeta personal entera, ni con escritura ni sin ella', () => {
    for (const y of [yamlMaquina(), yamlMaquina([casa, `${casa}/`, '~', `${casa}/app`], casa)]) {
      expect(y).not.toMatch(/location: "?~/)
      expect(y).not.toMatch(new RegExp(`location: "${casa}/?"`))
    }
    expect(yamlMaquina()).toMatch(/^mounts: \[\]$/m)
  })
  it('comparte con escritura solo las carpetas abiertas, y nunca las privadas', () => {
    const y = yamlMaquina([`${casa}/proyectos/tienda`, `${casa}/.ssh`, `${casa}/.config/x`, `${casa}/Library/Keychains`, '/etc', `${casa}/a"b`, `${casa}/x/../.ssh`], casa)
    const montadas = [...y.matchAll(/location: "([^"]+)"\n {4}writable: (\w+)/g)].map((m) => [m[1], m[2]])
    expect(montadas).toEqual([[`${casa}/proyectos/tienda`, 'true']])
  })
  it('decide qué se puede compartir', () => {
    expect([casa, `${casa}/`, `${casa}/app`, `${casa}/.aws`, `${casa}/Library`, `${casa}/app/.git`, '/tmp/x', `${casa}2/x`, `${casa}/a\nb`].map((p) => compartible(p, casa))).toEqual([false, false, true, false, false, true, false, false, false])
  })
  it('arranca solo imágenes con huella y sin containerd', () => {
    const y = yamlMaquina()
    for (const [url, huella] of Object.values(IMAGENES)) {
      expect(url).toMatch(/^https:\/\/cloud\.debian\.org\/images\/cloud\/trixie\/\d{8}-\d+\//)
      expect(y).toContain(`digest: "${huella}"`)
    }
    expect(y).toMatch(/containerd:\n {2}system: false\n {2}user: false/)
    expect(y).toContain('vmType: vz')
  })
  it('cuenta en simple lo que hace Lima', () => {
    expect(queHace('time="x" level=info msg="Downloading the image (debian-13.qcow2)"')).toBe('Bajando Linux…')
    expect(queHace('level=info msg="READY. Run `limactl shell puzel`"')).toBe('Linux está listo.')
    expect(queHace('nada')).toBeNull()
  })
})

it('cada sistema baja su propio instalador al actualizar', () => {
  expect([archivoDe('windows', 'x64'), archivoDe('linux', 'x64', true), archivoDe('linux', 'x64'), archivoDe('linux', 'arm64', true), archivoDe('mac', 'arm64'), archivoDe('mac', 'x64')]).toEqual(['Puzel-Instalador.exe', 'Puzel-x86_64.AppImage', 'Puzel-amd64.deb', 'Puzel-aarch64.AppImage', 'Puzel-Mac-AppleSilicon.dmg', 'Puzel-Mac-Intel.dmg'])
})
