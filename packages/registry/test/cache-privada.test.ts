import { chmodSync, mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { baseCacheElegida, carpetaCache, comprobarPrivada } from '../scripts/importers/cache-privada'

const unix = process.getuid !== undefined
let d = ''
afterEach(() => d && rmSync(d, { recursive: true, force: true }))
const nueva = () => (d = mkdtempSync(join(tmpdir(), 'cache-privada-')))

describe.runIf(unix)('caché privada de los importers', () => {
  it('crea la carpeta con permisos 0700 bajo XDG_CACHE_HOME', () => {
    const dir = carpetaCache('animata', { XDG_CACHE_HOME: nueva() })
    expect(dir).toBe(join(d, 'puzel-import', 'animata'))
    expect(statSync(dir).mode & 0o777).toBe(0o700)
  })
  it('usa PUZEL_IMPORT_CACHE y, si falta, TGH_IMPORT_CACHE (el nombre de antes)', () => {
    expect(baseCacheElegida({ PUZEL_IMPORT_CACHE: '/a', TGH_IMPORT_CACHE: '/b' })).toBe('/a')
    expect(baseCacheElegida({ TGH_IMPORT_CACHE: '/b' })).toBe('/b')
    expect(baseCacheElegida({})).toBeUndefined()
    expect(carpetaCache('html', { TGH_IMPORT_CACHE: nueva() })).toBe(join(d, 'html'))
  })
  it('rechaza una carpeta con permisos para otros', () => {
    const dir = join(nueva(), 'abierta')
    mkdirSync(dir, { mode: 0o755 })
    chmodSync(dir, 0o755)
    expect(() => comprobarPrivada(dir)).toThrow(/otros usuarios/)
    expect(() => carpetaCache('abierta', { PUZEL_IMPORT_CACHE: d })).toThrow(/chmod 700/)
  })
  it('rechaza una carpeta de otro usuario', () => {
    const dir = join(nueva(), 'ajena')
    mkdirSync(dir, { mode: 0o700 })
    expect(() => comprobarPrivada(dir, process.getuid!() + 1)).toThrow(/otro usuario/)
  })
  it('rechaza un enlace en lugar de carpeta', () => {
    const real = join(nueva(), 'real')
    mkdirSync(real, { mode: 0o700 })
    symlinkSync(real, join(d, 'enlace'))
    expect(() => comprobarPrivada(join(d, 'enlace'))).toThrow(/no es una carpeta/)
  })
})
