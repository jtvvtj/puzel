import { spawnSync } from 'node:child_process'
import { appendFileSync, chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as C from '../src/cambios'
import { revisarConfig } from '../src/git'
import * as S from '../src/scm'

vi.setConfig({ testTimeout: 90_000 })
const casa = mkdtempSync(join(tmpdir(), 'puzel-scm-seg-'))
const antes = { HOME: process.env.HOME, XDG: process.env.XDG_CONFIG_HOME }
const git = (dir: string, ...a: string[]) => {
  const r = spawnSync('git', a, { cwd: dir, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(r.stderr)
  return r.stdout.trim()
}
beforeAll(() => {
  process.env.HOME = casa
  delete process.env.XDG_CONFIG_HOME
  writeFileSync(join(casa, '.gitconfig'), '[user]\n\tname = Ana\n\temail = ana@example.com\n[init]\n\tdefaultBranch = main\n')
})
afterAll(() => {
  process.env.HOME = antes.HOME!
  if (antes.XDG) process.env.XDG_CONFIG_HOME = antes.XDG
  rmSync(casa, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
})

/**
 * Una carpeta donde la IA (o un repo bajado de internet) dejó un remoto cuyo NOMBRE es una opción de git
 * («--upload-pack=./malo.sh»). Si Puzel pasa ese nombre tal cual a `git fetch`, git lo toma como opción y corre el script.
 */
function carpetaConRemotoTrampa() {
  const d = mkdtempSync(join(casa, 'r-'))
  const origen = join(d, 'origen')
  const app = join(d, 'app')
  mkdirSync(origen)
  git(origen, 'init', '-q', '-b', 'main')
  git(origen, 'commit', '-q', '--allow-empty', '-m', 'a')
  git(d, 'clone', '-q', origen, app)
  git(origen, 'commit', '-q', '--allow-empty', '-m', 'b')
  const marca = join(d, 'CORRIO')
  writeFileSync(join(app, 'malo.sh'), `#!/bin/sh\ntouch '${marca}'\nexec git-upload-pack "$@"\n`)
  chmodSync(join(app, 'malo.sh'), 0o755)
  const nombre = '--upload-pack=./malo.sh'
  appendFileSync(join(app, '.git', 'config'), `[remote "${nombre}"]\n\turl = ${origen}\n\tfetch = +refs/heads/*:refs/remotes/${nombre}/*\n`)
  appendFileSync(join(app, '.git', 'config'), `[branch "main"]\n\tremote = ${nombre}\n`)
  return { app, marca }
}

describe('remotos con nombre de opción', () => {
  it('revisarConfig rechaza un remoto o un branch.*.remote que empieza con «-»', () => {
    const { app } = carpetaConRemotoTrampa()
    expect(() => revisarConfig(join(app, '.git'))).toThrow()
  })
  it('bajar/traer/sincronizar no corren el script del nombre del remoto', () => {
    const { app, marca } = carpetaConRemotoTrampa()
    for (const f of [() => S.bajar(app), () => S.traer(app), () => S.sincronizar(app), () => S.publicar(app), () => C.estado(app)]) {
      try {
        f()
      } catch {}
    }
    expect(existsSync(marca)).toBe(false)
  })
})

describe('ramas con nombre de opción', () => {
  it('cambiar a una rama remota cuya local se llama como una opción («--orphan=x») no la pasa a git switch', () => {
    const d = mkdtempSync(join(casa, 'r-'))
    const origen = join(d, 'origen')
    const app = join(d, 'app')
    mkdirSync(origen)
    git(origen, 'init', '-q', '-b', 'main')
    writeFileSync(join(origen, 'a.txt'), 'a\n')
    git(origen, 'add', '-A')
    git(origen, 'commit', '-q', '-m', 'a')
    git(d, 'clone', '-q', origen, app)
    const h = git(app, 'rev-parse', 'HEAD')
    // la IA puede escribir refs a mano en .git (git no deja crearlas con estos nombres)
    for (const r of ['refs/heads/--orphan=x', 'refs/remotes/origin/--orphan=x']) {
      mkdirSync(join(app, '.git', r, '..'), { recursive: true })
      writeFileSync(join(app, '.git', r), `${h}\n`)
    }
    expect(() => S.cambiarRama(app, { nombre: 'origin/--orphan=x', remota: true })).toThrow()
    expect(git(app, 'symbolic-ref', '--short', 'HEAD')).toBe('main')
    expect(existsSync(join(app, 'a.txt'))).toBe(true)
  })
})

it('rutas con salto de línea o con .git en cualquier nivel (sin importar mayúsculas) no sirven', async () => {
  const { rutaSegura } = await import('../src/scm')
  for (const r of ['a\nb', 'x/.GIT/config', '.Git/HEAD', 'sub/.git/hooks/pre-commit', 'a\rb']) expect(() => rutaSegura(r)).toThrow()
  expect(rutaSegura('src/.gitignore')).toBe('src/.gitignore')
})

it('un puzel-borrados.json que es un enlace no deja pisar un archivo de afuera', () => {
  const d = mkdtempSync(join(casa, 'r-'))
  git(d, 'init', '-q', '-b', 'main')
  git(d, 'commit', '-q', '--allow-empty', '-m', 'a')
  git(d, 'branch', 'otra')
  const afuera = join(casa, 'perfil-mio')
  writeFileSync(afuera, 'mio')
  symlinkSync(afuera, join(d, '.git', 'puzel-borrados.json'))
  S.borrarRama(d, { nombre: 'otra' })
  expect(readFileSync(afuera, 'utf8')).toBe('mio')
  const [b] = S.borrados(d)
  expect(b?.nombre).toBe('otra')
  S.recuperar(d, { id: b!.id })
  expect(git(d, 'branch', '--list', 'otra')).toContain('otra')
})
it('un registro de borrados manipulado no cuela opciones ni valores raros a git', () => {
  const d = mkdtempSync(join(casa, 'r-'))
  git(d, 'init', '-q', '-b', 'main')
  git(d, 'commit', '-q', '--allow-empty', '-m', 'a')
  const hash = git(d, 'rev-parse', 'HEAD')
  const b = (id: unknown, nombre: string, h: unknown = hash) => ({ id, tipo: 'rama', nombre, mensaje: '', hash: h, cuando: '' })
  writeFileSync(join(d, '.git', 'puzel-borrados.json'), JSON.stringify([b('a-000001', '--force'), b('a-000002', '../../x'), b(['a-000003'], 'c'), b('a-000004', 'd', [hash]), b('../../heads/main', 'e')]))
  expect(S.borrados(d).map((x) => x.id)).toEqual(['a-000001', 'a-000002'])
  for (const id of ['a-000001', 'a-000002']) expect(() => S.recuperar(d, { id })).toThrow()
  expect(git(d, 'for-each-ref', '--format=%(refname)')).toBe('refs/heads/main')
})
