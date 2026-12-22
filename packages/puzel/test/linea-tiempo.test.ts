import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { commitsDe, contenidoEn, ignoradas, leerLog, lineaDeTiempo, puntos, restaurarArchivo, rutaDeHistorial } from '../src/linea-tiempo'
import { guardarVersion } from '../src/versiones'

const git = (d: string, ...a: string[]) => spawnSync('git', a, { cwd: d, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: '/nonexistent', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 'Ana Pérez', GIT_AUTHOR_EMAIL: 'ana@ejemplo.cl', GIT_COMMITTER_NAME: 'Ana Pérez', GIT_COMMITTER_EMAIL: 'ana@ejemplo.cl' } as NodeJS.ProcessEnv })
function app() {
  const r = mkdtempSync(join(tmpdir(), 'puzel-tiempo-'))
  const d = join(r, 'tienda')
  const pon = (f: string, t: string) => (mkdirSync(join(d, f, '..'), { recursive: true }), writeFileSync(join(d, f), t))
  pon('src/page.tsx', 'uno\n')
  pon('package.json', '{}\n')
  pon('.gitignore', 'node_modules/\n*.log\n')
  git(d, 'init', '-q', '-b', 'main')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'Primera versión')
  return { r, d, pon }
}

describe('lectura del log', () => {
  it('lee cabeceras y cuentas, con binarios y sin cambios', () => {
    const out = '\x01aaa\x1ftres\0\x01bbb\x1fdos\0\n1\t0\tx\0-\t-\tz\0\x01ccc\x1funo\0\n12\t3\tsrc/a b.ts\0'
    expect(leerLog(out)).toEqual([
      { cab: 'aaa\x1ftres', cuentas: [] },
      { cab: 'bbb\x1fdos', cuentas: [{ ruta: 'x', mas: 1, menos: 0 }, { ruta: 'z', mas: 0, menos: 0, binario: true }] },
      { cab: 'ccc\x1funo', cuentas: [{ ruta: 'src/a b.ts', mas: 12, menos: 3 }] },
    ])
  })
  it('no acepta rutas raras, claves ni lo de Puzel', () => {
    expect(rutaDeHistorial('src/page.tsx')).toBe('src/page.tsx')
    for (const r of ['', '../x', 'a/../b', '/etc/passwd', 'C:/x', '.env', 'datos/app.db', '.puzel/taller.json', '.git/config', 'a//b', 3]) expect(() => rutaDeHistorial(r)).toThrow()
  })
})

describe('línea de tiempo de un archivo', () => {
  it('mezcla puntos de regreso (con quién) y commits (con autor), con renglones +/−', () => {
    const { r, d, pon } = app()
    guardarVersion(r, 'tienda', 'Así empezó')
    pon('src/page.tsx', 'uno\ndos\ntres\n')
    guardarVersion(r, 'tienda', 'Cambios de OpenCode en la terminal', undefined, 'OpenCode en la terminal')
    pon('package.json', '{"a":1}\n')
    guardarVersion(r, 'tienda', 'Otro archivo', undefined, 'Chat')
    pon('src/page.tsx', 'tres\n')
    git(d, 'commit', '-qam', 'Achica la portada')
    const l = lineaDeTiempo(r, 'tienda', 'src/page.tsx')
    expect(l.locales.map((p) => [p.texto, p.quien, p.mas, p.menos])).toEqual([
      ['Cambios de OpenCode en la terminal', 'OpenCode en la terminal', 2, 0],
      ['Así empezó', undefined, 1, 0],
    ])
    expect(l.git.map((c) => [c.mensaje, c.autor, c.correo, c.mas, c.menos])).toEqual([
      ['Achica la portada', 'Ana Pérez', 'ana@ejemplo.cl', 1, 1],
      ['Primera versión', 'Ana Pérez', 'ana@ejemplo.cl', 1, 0],
    ])
    expect(l.git[0]!.hash).toMatch(/^[a-f0-9]{40}$/)
    expect(l.git[0]!.padre).toBe(l.git[1]!.hash)
    expect(l.git[1]!.padre).toBeNull()
    expect(commitsDe(r, 'tienda', 'no-existe.ts')).toEqual([])
    // todos los puntos, con lo que cambió cada uno
    const ps = puntos(r, 'tienda')
    expect(ps.map((p) => [p.quien ?? '', p.archivos.map((a) => a.ruta).join(','), p.mas, p.menos])).toEqual([
      ['Chat', 'package.json', 1, 1],
      ['OpenCode en la terminal', 'src/page.tsx', 2, 0],
      ['', '.gitignore,package.json,src/page.tsx', 4, 0],
    ])
  })

  it('da el contenido en un momento y lo restaura, solo si el momento es de verdad', () => {
    const { r, d, pon } = app()
    const v = guardarVersion(r, 'tienda', 'Así empezó')
    pon('src/page.tsx', 'cambiado\n')
    pon('src/nuevo.tsx', 'nuevo\n')
    const head = git(d, 'rev-parse', 'HEAD').stdout.trim()
    expect(contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'local', ref: v.id })).toMatchObject({ texto: 'uno\n', binario: false })
    expect(contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'git', ref: head }).texto).toBe('uno\n')
    expect(contenidoEn(r, 'tienda', { ruta: 'src/nuevo.tsx', fuente: 'local', ref: v.id }).texto).toBeNull()
    // un commit de la rama no es un punto de regreso, ni algo inventado
    expect(() => contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'local', ref: head })).toThrow()
    expect(() => contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'git', ref: 'f'.repeat(40) })).toThrow()
    expect(() => contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'git', ref: '--help' })).toThrow()
    expect(() => contenidoEn(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'otra', ref: head })).toThrow()
    restaurarArchivo(r, 'tienda', { ruta: 'src/page.tsx', fuente: 'local', ref: v.id })
    expect(readFileSync(join(d, 'src/page.tsx'), 'utf8')).toBe('uno\n')
    expect(() => restaurarArchivo(r, 'tienda', { ruta: 'src/nuevo.tsx', fuente: 'local', ref: v.id })).toThrow('no existía')
    expect(readFileSync(join(d, 'src/nuevo.tsx'), 'utf8')).toBe('nuevo\n')
  })

  it('no restaura a través de un enlace', () => {
    const { r, d } = app()
    const head = git(d, 'rev-parse', 'HEAD').stdout.trim()
    const afuera = mkdtempSync(join(tmpdir(), 'puzel-afuera-'))
    symlinkSync(afuera, join(d, 'src', 'enlace'))
    git(d, 'add', '-A')
    git(d, 'commit', '-qm', 'enlace')
    mkdirSync(join(afuera, 'x'), { recursive: true })
    expect(() => restaurarArchivo(r, 'tienda', { ruta: 'src/enlace/page.tsx', fuente: 'git', ref: head })).toThrow()
  })

  it('sin Git no hay nada (y no falla)', () => {
    const r = mkdtempSync(join(tmpdir(), 'puzel-tiempo-'))
    mkdirSync(join(r, 'sola'))
    expect(lineaDeTiempo(r, 'sola', 'a.ts')).toEqual({ locales: [], git: [] })
    expect(ignoradas(join(r, 'sola'), ['a.ts'])).toEqual([])
  })
})

it('dice qué ignora Git, carpetas con «/»', () => {
  const { d, pon } = app()
  pon('node_modules/x/i.js', 'x')
  pon('error.log', 'x')
  expect(ignoradas(d, ['node_modules/', 'error.log', 'src/', 'src/page.tsx', 'package.json']).sort()).toEqual(['error.log', 'node_modules/'])
  expect(ignoradas(d, [])).toEqual([])
})
