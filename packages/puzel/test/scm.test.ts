import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as S from '../src/scm'
import { servirTaller, Taller } from '../src/taller'
import { guardarVersion, versiones, volverA } from '../src/versiones'

// cada paso corre git de verdad varias veces: en WSL con carga puede tardar
vi.setConfig({ testTimeout: 90_000 })
const casa = mkdtempSync(join(tmpdir(), 'puzel-scm-'))
const antes = { HOME: process.env.HOME, XDG: process.env.XDG_CONFIG_HOME }
const git = (dir: string, ...a: string[]) => {
  const r = spawnSync('git', a, { cwd: dir, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(r.stderr)
  return r.stdout.trim()
}
const pon = (d: string, f: string, t: string) => (mkdirSync(join(d, f, '..'), { recursive: true }), writeFileSync(join(d, f), t))
const lee = (d: string, f: string) => readFileSync(join(d, f), 'utf8')
let n = 0
/** Un repositorio nuevo con un primer commit. */
const repo = (archivos: Record<string, string> = { 'a.txt': 'uno\ndos\ntres\n' }) => {
  const d = join(casa, `r${++n}`)
  mkdirSync(d, { recursive: true })
  git(d, 'init', '-q', '-b', 'main')
  for (const [f, t] of Object.entries(archivos)) pon(d, f, t)
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'Primero')
  return d
}
const rutas = (xs: { ruta: string }[]) => xs.map((x) => x.ruta)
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

describe('estado', () => {
  it('cuatro grupos con letra y estado de VS Code, + y −, internos marcados y fuera del conteo', () => {
    const d = repo({ 'a.txt': 'uno\ndos\n', 'b.txt': 'b\n', 'c.txt': 'c\n', 'viejo.txt': 'mover\n' })
    pon(d, 'a.txt', 'uno\nDOS\ntres\n')
    git(d, 'add', 'a.txt')
    pon(d, 'a.txt', 'uno\nDOS\ntres\ncuatro\n')
    git(d, 'rm', '-q', 'b.txt')
    git(d, 'mv', 'viejo.txt', 'nuevo.txt')
    rmSync(join(d, 'c.txt'))
    pon(d, 'nuevo/x.ts', 'a\nb\nc')
    pon(d, '.env', 'CLAVE=1\n')
    pon(d, '.claude/settings.json', '{}\n')
    pon(d, 'opencode.json', '{}\n')
    pon(d, '.puzel/taller.json', '{}\n')
    const e = S.estadoScm(d)
    expect(e).toMatchObject({ repo: true, rama: 'main', head: { asunto: 'Primero' }, upstream: null, operacion: null, ultimoMensaje: 'Primero' })
    expect(e.grupos.indice.map((c) => [c.ruta, c.letra, c.estado, c.antes ?? ''])).toEqual([
      ['a.txt', 'M', 'INDEX_MODIFIED', ''], ['b.txt', 'D', 'INDEX_DELETED', ''], ['nuevo.txt', 'R', 'INDEX_RENAMED', 'viejo.txt'],
    ])
    expect(e.grupos.indice[0]).toMatchObject({ mas: 2, menos: 1 })
    expect(e.grupos.arbol.map((c) => [c.ruta, c.letra, c.estado])).toEqual([['a.txt', 'M', 'MODIFIED'], ['c.txt', 'D', 'DELETED']])
    expect(e.grupos.arbol[0]).toMatchObject({ mas: 1, menos: 0 })
    const u = e.grupos.sinSeguir
    expect(rutas(u)).toEqual(['.claude/settings.json', '.env', '.puzel/taller.json', 'nuevo/x.ts', 'opencode.json'])
    expect(u.map((c) => c.letra)).toEqual(['U', 'U', 'U', 'U', 'U'])
    expect(u.filter((c) => c.interno).map((c) => c.ruta)).toEqual(['.claude/settings.json', '.puzel/taller.json', 'opencode.json'])
    expect(u.find((c) => c.ruta === '.env')).toMatchObject({ secreto: true, interno: false })
    expect(u.find((c) => c.ruta === 'nuevo/x.ts')).toMatchObject({ mas: 3, menos: 0 })
    expect(e.internos).toBe(3)
    expect(e.conteo).toBe(3 + 2 + 2)
  })
  it('sin Git: repo false', () => {
    const d = join(casa, 'sin-git')
    mkdirSync(d)
    expect(S.estadoScm(d)).toMatchObject({ repo: false, grupos: { arbol: [] } })
  })
})

describe('bloques', () => {
  it('aplica y revierte bloques elegidos, con inserciones, borrados y sin salto final', () => {
    const a = 'a\nb\nc\nd\ne\n'
    const b = 'a\nB\nc\ne\nf'
    const { bloques, mas, menos } = S.bloquesDe(a, b)
    expect(bloques).toEqual([
      { antesDesde: 2, antesHasta: 3, despuesDesde: 2, despuesHasta: 3 },
      { antesDesde: 4, antesHasta: 5, despuesDesde: 4, despuesHasta: 4 },
      { antesDesde: 6, antesHasta: 6, despuesDesde: 5, despuesHasta: 6 },
    ])
    expect([mas, menos]).toEqual([2, 2])
    expect(S.aplicarBloques(a, b, bloques)).toBe(b)
    expect(S.aplicarBloques(a, b, [bloques[0]!])).toBe('a\nB\nc\nd\ne\n')
    expect(S.revertirBloques(a, b, [bloques[0]!])).toBe('a\nb\nc\ne\nf')
    expect(S.aplicarBloques(a, b, [bloques[1]!])).toBe('a\nb\nc\ne\n')
    expect(S.revertirBloques(a, b, bloques)).toBe(a)
    // inserción pura y borrado puro
    const ins = S.bloquesDe('x\nz\n', 'x\ny\nz\n').bloques
    expect(ins).toEqual([{ antesDesde: 2, antesHasta: 2, despuesDesde: 2, despuesHasta: 3 }])
    expect(S.aplicarBloques('x\nz\n', 'x\ny\nz\n', ins)).toBe('x\ny\nz\n')
    const bor = S.bloquesDe('x\ny\nz\n', 'x\nz\n').bloques
    expect(S.aplicarBloques('x\ny\nz\n', 'x\nz\n', bor)).toBe('x\nz\n')
    expect(S.aplicarBloques('', 'nuevo\n', S.bloquesDe('', 'nuevo\n').bloques)).toBe('nuevo\n')
    expect(() => S.aplicarBloques(a, b, [{ antesDesde: 9, antesHasta: 12, despuesDesde: 1, despuesHasta: 1 }])).toThrow()
    expect(() => S.aplicarBloques(a, b, [bloques[1]!, { antesDesde: 4, antesHasta: 5, despuesDesde: 4, despuesHasta: 4 }])).toThrow()
  })

  it('almacena, quita y descarta un solo bloque de un archivo', () => {
    const lineas = Array.from({ length: 20 }, (_, i) => `l${i + 1}`)
    const d = repo({ 'a.txt': `${lineas.join('\n')}\n` })
    const cambiado = [...lineas]
    cambiado[1] = 'DOS'
    cambiado[17] = 'DIECIOCHO'
    pon(d, 'a.txt', `${cambiado.join('\n')}\n`)
    const dif = S.diferencia(d, { ruta: 'a.txt', lado: 'arbol' })
    expect(dif).toMatchObject({ lado: 'arbol', letra: 'M', existeOriginal: true, existeModificado: true, mas: 2, menos: 2, tituloOriginal: 'a.txt (índice)', tituloModificado: 'a.txt (árbol de trabajo)' })
    expect(dif.bloques).toHaveLength(2)
    // una huella vieja no sirve
    expect(() => S.almacenarBloque(d, { ruta: 'a.txt', bloques: [dif.bloques[0]], huella: 'x'.repeat(40) })).toThrow(/cambió/)
    let e = S.almacenarBloque(d, { ruta: 'a.txt', bloques: [dif.bloques[0]], huella: dif.huella })
    expect(rutas(e.grupos.indice)).toEqual(['a.txt'])
    expect(git(d, 'show', ':a.txt').split('\n').slice(0, 2)).toEqual(['l1', 'DOS'])
    expect(git(d, 'show', ':a.txt')).toContain('l18')
    const idx = S.diferencia(d, { ruta: 'a.txt', lado: 'indice' })
    expect(idx).toMatchObject({ mas: 1, menos: 1, tituloOriginal: 'a.txt (HEAD)', tituloModificado: 'a.txt (índice)' })
    // quitar ese bloque deja el índice como HEAD
    e = S.quitarBloque(d, { ruta: 'a.txt', bloques: idx.bloques, huella: idx.huella })
    expect(e.grupos.indice).toEqual([])
    // descartar el segundo bloque en la carpeta
    const otra = S.diferencia(d, { ruta: 'a.txt', lado: 'arbol' })
    S.descartarBloque(d, { ruta: 'a.txt', bloques: [otra.bloques[1]], huella: otra.huella })
    expect(lee(d, 'a.txt')).toContain('DOS')
    expect(lee(d, 'a.txt')).toContain('l18')
    expect(lee(d, 'a.txt')).not.toContain('DIECIOCHO')
    // un archivo nuevo, por bloque: queda en el índice con solo ese pedazo
    pon(d, 'n.txt', 'x\n')
    const nu = S.diferencia(d, { ruta: 'n.txt', lado: 'arbol' })
    expect(nu).toMatchObject({ existeOriginal: false, letra: 'U', titulo: 'n.txt (árbol de trabajo)' })
    S.almacenarBloque(d, { ruta: 'n.txt', bloques: nu.bloques })
    expect(git(d, 'show', ':n.txt')).toBe('x')
    // bloques malos
    expect(() => S.almacenarBloque(d, { ruta: 'a.txt', bloques: [] })).toThrow()
    expect(() => S.almacenarBloque(d, { ruta: 'a.txt', bloques: [{ antesDesde: -1 }] })).toThrow()
    expect(() => S.almacenarBloque(d, { ruta: 'no-esta.txt', bloques: [{ antesDesde: 1, antesHasta: 1, despuesDesde: 1, despuesHasta: 2 }] })).toThrow()
  })

  it('no escribe fuera de la carpeta ni sigue enlaces', () => {
    const d = repo()
    writeFileSync(join(casa, 'afuera.txt'), 'secreto\n')
    symlinkSync(join(casa, 'afuera.txt'), join(d, 'enlace.txt'))
    for (const ruta of ['../afuera.txt', '/etc/passwd', 'a/../../x', '.git/config', '', 'a\0b', 'c:\\x'])
      expect(() => S.diferencia(d, { ruta, lado: 'arbol' }), ruta).toThrow()
    expect(() => S.descartarBloque(d, { ruta: 'enlace.txt', bloques: [{ antesDesde: 1, antesHasta: 1, despuesDesde: 1, despuesHasta: 2 }] })).toThrow()
    expect(readFileSync(join(casa, 'afuera.txt'), 'utf8')).toBe('secreto\n')
  })
})

describe('diferencias', () => {
  it('los tres lados, archivo nuevo y borrado, binario', () => {
    const d = repo({ 'a.txt': 'uno\n', 'b.txt': 'b\n', 'img.bin': 'x\0y' })
    pon(d, 'a.txt', 'uno\nindice\n')
    git(d, 'add', 'a.txt')
    pon(d, 'a.txt', 'uno\nindice\ncarpeta\n')
    rmSync(join(d, 'b.txt'))
    pon(d, 'img.bin', 'z\0w')
    expect(S.diferencia(d, { ruta: 'a.txt', lado: 'indice' })).toMatchObject({ original: 'uno\n', modificado: 'uno\nindice\n' })
    expect(S.diferencia(d, { ruta: 'a.txt', lado: 'arbol' })).toMatchObject({ original: 'uno\nindice\n', modificado: 'uno\nindice\ncarpeta\n' })
    expect(S.diferencia(d, { ruta: 'a.txt', lado: 'todo' })).toMatchObject({ original: 'uno\n', modificado: 'uno\nindice\ncarpeta\n', mas: 2, menos: 0 })
    expect(S.diferencia(d, { ruta: 'b.txt', lado: 'arbol' })).toMatchObject({ existeModificado: false, original: 'b\n', modificado: '', letra: 'D', titulo: 'b.txt (índice)' })
    expect(S.diferencia(d, { ruta: 'img.bin', lado: 'arbol' })).toMatchObject({ binario: true, original: '', modificado: '' })
    expect(() => S.diferencia(d, { ruta: 'a.txt', lado: 'otro' })).toThrow()
    expect(S.original(d, { ruta: 'a.txt' })).toEqual({ texto: 'uno\n' })
    expect(S.original(d, { ruta: 'a.txt', de: 'indice' })).toEqual({ texto: 'uno\nindice\n' })
    expect(S.original(d, { ruta: 'no.txt' })).toEqual({ texto: null })
  })
})

describe('almacenar, descartar y confirmar', () => {
  it('«todo» nunca toca internos ni secretos; a mano, los secretos no', () => {
    const d = repo()
    pon(d, 'a.txt', 'cambio\n')
    pon(d, 'n.txt', 'nuevo\n')
    pon(d, '.env', 'X=1\n')
    pon(d, '.opencode/x.json', '{}\n')
    pon(d, '.mcp.json', '{}\n')
    let e = S.almacenar(d, {})
    expect(rutas(e.grupos.indice)).toEqual(['a.txt', 'n.txt'])
    expect(rutas(e.grupos.sinSeguir)).toEqual(['.env', '.mcp.json', '.opencode/x.json'])
    expect(() => S.almacenar(d, { rutas: ['.env'] })).toThrow(/claves|datos/)
    expect(() => S.almacenar(d, { rutas: ['no-esta'] })).toThrow()
    e = S.quitar(d, { rutas: ['n.txt'] })
    expect(rutas(e.grupos.indice)).toEqual(['a.txt'])
    e = S.quitar(d, {})
    expect(e.grupos.indice).toEqual([])
    // descartar todo: vuelve a.txt y borra n.txt, pero no los internos ni la clave
    e = S.descartar(d, {})
    expect(lee(d, 'a.txt')).toBe('uno\ndos\ntres\n')
    expect(existsSync(join(d, 'n.txt'))).toBe(false)
    expect(existsSync(join(d, '.env'))).toBe(true)
    expect(existsSync(join(d, '.opencode/x.json'))).toBe(true)
    expect(existsSync(join(d, '.mcp.json'))).toBe(true)
    // descartar uno a mano sí
    S.descartar(d, { rutas: ['.mcp.json'] })
    expect(existsSync(join(d, '.mcp.json'))).toBe(false)
  })

  it('confirmar: lo almacenado; sin nada almacenado, todo (smart commit); modificar; deshacer', () => {
    const d = repo()
    pon(d, 'a.txt', 'a2\n')
    pon(d, 'b.txt', 'b\n')
    pon(d, '.claude/x', 'x\n')
    pon(d, 'datos/db.json', '{}\n')
    expect(() => S.confirmar(d, { mensaje: '  ' })).toThrow()
    let e = S.confirmar(d, { mensaje: 'Todo junto' })
    expect(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort()).toEqual(['a.txt', 'b.txt'])
    expect(rutas(e.grupos.sinSeguir)).toEqual(['.claude/x', 'datos/db.json'])
    expect(() => S.confirmar(d, { mensaje: 'nada' })).toThrow()
    pon(d, 'a.txt', 'a3\n')
    pon(d, 'c.txt', 'c\n')
    S.almacenar(d, { rutas: ['c.txt'] })
    e = S.confirmar(d, { mensaje: '-c solo\n\ncon cuerpo' })
    expect(git(d, 'log', '-1', '--format=%B')).toBe('-c solo\n\ncon cuerpo')
    expect(git(d, 'show', '--name-only', '--format=', 'HEAD')).toBe('c.txt')
    expect(rutas(e.grupos.arbol)).toEqual(['a.txt'])
    // «Confirmar todo» con algo almacenado: suma lo demás
    pon(d, 'd.txt', 'd\n')
    S.almacenar(d, { rutas: ['d.txt'] })
    S.confirmar(d, { mensaje: 'Todo', todo: true })
    expect(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort()).toEqual(['a.txt', 'd.txt'])
    // modificar: mismo padre, otro mensaje; sin mensaje deja el de antes
    const padre = git(d, 'rev-parse', 'HEAD~1')
    S.confirmar(d, { mensaje: 'Todo, mejor dicho', enmendar: true })
    expect(git(d, 'log', '-1', '--format=%s')).toBe('Todo, mejor dicho')
    expect(git(d, 'rev-parse', 'HEAD~1')).toBe(padre)
    pon(d, 'e.txt', 'e\n')
    S.almacenar(d, { rutas: ['e.txt'] })
    e = S.confirmar(d, { enmendar: true })
    expect(e.ultimoMensaje).toBe('Todo, mejor dicho')
    expect(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort()).toEqual(['a.txt', 'd.txt', 'e.txt'])
    expect(S.confirmar(d, { mensaje: 'vacío', vacio: true }).head?.asunto).toBe('vacío')
    // deshacer: lo de la última queda almacenado
    e = S.deshacerConfirmacion(d)
    expect(e.head?.asunto).toBe('Todo, mejor dicho')
    e = S.deshacerConfirmacion(d)
    expect(rutas(e.grupos.indice)).toEqual(['a.txt', 'd.txt', 'e.txt'])
    // hasta el primero: todo queda almacenado y no hay HEAD
    S.deshacerConfirmacion(d)
    S.deshacerConfirmacion(d)
    e = S.deshacerConfirmacion(d)
    expect(e.head).toBeNull()
    expect(rutas(e.grupos.indice)).toContain('b.txt')
    expect(() => S.deshacerConfirmacion(d)).toThrow()
  })

  it('no firma ni corre ganchos', () => {
    const d = repo()
    pon(d, '.git/hooks/pre-commit', '#!/bin/sh\ntouch HOOK\nexit 1\n')
    spawnSync('chmod', ['+x', join(d, '.git/hooks/pre-commit')])
    writeFileSync(join(casa, '.gitconfig'), '[user]\n\tname = Ana\n\temail = ana@example.com\n[commit]\n\tgpgsign = true\n[gpg]\n\tprogram = /bin/false\n')
    try {
      pon(d, 'a.txt', 'x\n')
      S.confirmar(d, { mensaje: 'Sin firma' })
      expect(git(d, 'log', '-1', '--format=%s %an')).toBe('Sin firma Ana')
      expect(existsSync(join(d, 'HOOK'))).toBe(false)
    } finally {
      writeFileSync(join(casa, '.gitconfig'), '[user]\n\tname = Ana\n\temail = ana@example.com\n[init]\n\tdefaultBranch = main\n')
    }
  })
})

describe('ramas, remotos y sincronizar', () => {
  it('crear, cambiar, renombrar, borrar; publicar, subir, traer, bajar, sincronizar; remotas', () => {
    const origen = join(casa, `origen${++n}.git`)
    git(casa, 'init', '-q', '--bare', '-b', 'main', origen)
    const d = repo()
    git(d, 'remote', 'add', 'origin', origen)
    let e = S.publicar(d)
    expect(e.upstream).toEqual({ remoto: 'origin', rama: 'main', nombre: 'origin/main' })
    expect(e.remotos).toEqual([{ nombre: 'origin', url: origen }])
    // otra copia que sube algo
    const otra = join(casa, `otra${n}`)
    git(casa, 'clone', '-q', origen, otra)
    pon(otra, 'a.txt', 'de la otra\n')
    git(otra, 'commit', '-qam', 'De la otra')
    git(otra, 'push', '-q')
    e = S.traer(d)
    expect([e.atras, e.adelante]).toEqual([1, 0])
    e = S.bajar(d)
    expect(lee(d, 'a.txt')).toBe('de la otra\n')
    expect(e.atras).toBe(0)
    // los dos cambian: sincronizar junta (merge) y sube
    pon(otra, 'o.txt', 'o\n')
    git(otra, 'add', '-A')
    git(otra, 'commit', '-qm', 'Otro archivo')
    git(otra, 'push', '-q')
    pon(d, 'm.txt', 'm\n')
    S.confirmar(d, { mensaje: 'Mío' })
    S.traer(d)
    e = S.sincronizar(d)
    expect([e.adelante, e.atras]).toEqual([0, 0])
    expect(existsSync(join(d, 'o.txt'))).toBe(true)
    expect(git(origen, 'log', '-1', '--format=%P', 'main').split(' ')).toHaveLength(2)
    // subir no deja pasar claves
    pon(d, 'conf.ts', 'const k = "sk-ant-api03-' + 'a'.repeat(90) + '"\n')
    S.confirmar(d, { mensaje: 'Con clave' })
    expect(() => S.subir(d)).toThrow()
    S.deshacerConfirmacion(d)
    S.quitar(d, {})
    rmSync(join(d, 'conf.ts'))
    // ramas
    e = S.crearRama(d, { nombre: 'nueva' })
    expect(e.rama).toBe('nueva')
    e = S.crearRama(d, { nombre: 'quieta', cambiar: false, desde: 'main' })
    expect(e.rama).toBe('nueva')
    expect(() => S.crearRama(d, { nombre: 'quieta' })).toThrow()
    for (const nombre of ['-x', 'a..b', 'HEAD', '--force', 'a b', 'x.lock']) expect(() => S.crearRama(d, { nombre }), nombre).toThrow()
    expect(() => S.crearRama(d, { nombre: 'z', desde: '--output=/tmp/x' })).toThrow()
    e = S.renombrarRama(d, { nombre: 'quieta', nuevo: 'tranquila' })
    const r = S.ramas(d)
    expect(r.actual).toBe('nueva')
    expect(r.ramas.filter((x) => x.tipo === 'local').map((x) => x.nombre).sort()).toEqual(['main', 'nueva', 'tranquila'])
    expect(r.ramas.find((x) => x.nombre === 'main')).toMatchObject({ completo: 'refs/heads/main', upstream: 'origin/main', adelante: 0, atras: 0 })
    expect(r.ramas.find((x) => x.nombre === 'origin/main')).toMatchObject({ tipo: 'remota', remoto: 'origin' })
    expect(r.ramas.some((x) => x.nombre === 'origin/HEAD')).toBe(false)
    e = S.publicar(d)
    expect(e.upstream?.nombre).toBe('origin/nueva')
    S.cambiarRama(d, { nombre: 'main' })
    e = S.borrarRama(d, { nombre: 'tranquila' })
    expect(() => S.borrarRama(d, { nombre: 'main' })).toThrow()
    // rama remota que no tengo: se crea la local que la sigue
    git(otra, 'switch', '-q', '-c', 'de-otra')
    pon(otra, 'x.txt', 'x\n')
    git(otra, 'add', '-A')
    git(otra, 'commit', '-qm', 'X')
    git(otra, 'push', '-q', '-u', 'origin', 'de-otra')
    S.traer(d)
    e = S.cambiarRama(d, { nombre: 'origin/de-otra', remota: true })
    expect(e).toMatchObject({ rama: 'de-otra', upstream: { nombre: 'origin/de-otra' } })
    S.cambiarRama(d, { nombre: 'main' })
    e = S.borrarRamaRemota(d, { remoto: 'origin', nombre: 'nueva' })
    expect(git(origen, 'branch', '--format=%(refname:short)').split('\n').sort()).toEqual(['de-otra', 'main'])
    expect(() => S.borrarRamaRemota(d, { remoto: 'otro', nombre: 'nueva' })).toThrow()
    // HEAD separado
    const h = git(d, 'rev-parse', 'HEAD~1')
    e = S.cambiarRama(d, { nombre: h, separar: true })
    expect(e.rama).toBeNull()
    S.cambiarRama(d, { nombre: 'main' })
    // etiqueta
    S.crearEtiqueta(d, { nombre: 'v1.0', desde: h })
    expect(git(d, 'rev-parse', 'v1.0^{commit}')).toBe(h)
    expect(() => S.crearEtiqueta(d, { nombre: 'v1.0' })).toThrow()
  })

  it('fusionar con choques: grupo merge, diferencia de conflicto, resolver o anular; cherry-pick', () => {
    const d = repo({ 'a.txt': 'base\n' })
    git(d, 'switch', '-q', '-c', 'otra')
    pon(d, 'a.txt', 'de otra\n')
    git(d, 'commit', '-qam', 'Otra')
    const deOtra = git(d, 'rev-parse', 'HEAD')
    git(d, 'switch', '-q', 'main')
    pon(d, 'a.txt', 'de main\n')
    git(d, 'commit', '-qam', 'Main')
    let e = S.fusionar(d, { nombre: 'otra' })
    expect(e.operacion).toBe('fusion')
    expect(e.grupos.merge.map((c) => [c.ruta, c.letra, c.estado])).toEqual([['a.txt', '!', 'BOTH_MODIFIED']])
    expect(e.mensajeSugerido).toMatch(/Merge branch 'otra'/)
    const m = S.diferencia(d, { ruta: 'a.txt', lado: 'merge' })
    expect(m).toMatchObject({ original: 'de main\n', base: 'base\n', entrante: 'de otra\n' })
    expect(m.modificado).toContain('<<<<<<<')
    expect(() => S.confirmar(d, { mensaje: 'x' })).toThrow()
    e = S.abortar(d)
    expect(e.operacion).toBeNull()
    expect(lee(d, 'a.txt')).toBe('de main\n')
    expect(() => S.abortar(d)).toThrow()
    // otra vez, y se resuelve
    S.fusionar(d, { nombre: 'otra' })
    e = S.hacer(d, 'resolver', { ruta: 'a.txt', cual: 'entrante' })!
    expect(e.grupos.merge).toEqual([])
    e = S.confirmar(d, { mensaje: e.mensajeSugerido })
    expect(e.operacion).toBeNull()
    expect(lee(d, 'a.txt')).toBe('de otra\n')
    // cherry-pick
    git(d, 'switch', '-q', '-c', 'tercera', 'HEAD~2')
    expect(S.cherryPick(d, { hash: deOtra }).grupos.merge).toHaveLength(0)
    expect(git(d, 'log', '-1', '--format=%s')).toBe('Otra')
    expect(() => S.cherryPick(d, { hash: 'zzz' })).toThrow()
  })
})

describe('stash', () => {
  it('guardar (sin internos), lista, archivos, diferencia, aplicar, sacar, borrar', () => {
    const d = repo()
    pon(d, 'a.txt', 'cambio\n')
    pon(d, 'n.txt', 'nuevo\n')
    pon(d, '.puzel/x.json', '{}\n')
    let e = S.guardarStash(d, { mensaje: 'Para después' })
    expect(e.stashes).toBe(1)
    expect(rutas([...e.grupos.arbol, ...e.grupos.sinSeguir])).toEqual(['.puzel/x.json'])
    const l = S.stashes(d).stashes
    expect(l).toEqual([expect.objectContaining({ indice: 0, ref: 'stash@{0}', rama: 'main', mensaje: 'Para después' })])
    expect(S.archivosDeStash(d, { indice: 0 }).archivos.map((a) => [a.ruta, a.letra])).toEqual([['a.txt', 'M'], ['n.txt', 'U']])
    expect(S.diferenciaDe(d, { ruta: 'a.txt', stash: '0' })).toMatchObject({ lado: 'stash', original: 'uno\ndos\ntres\n', modificado: 'cambio\n' })
    expect(S.diferenciaDe(d, { ruta: 'n.txt', stash: '0' })).toMatchObject({ existeOriginal: false, modificado: 'nuevo\n' })
    e = S.usarStash(d, { indice: 0 }, 'apply')
    expect(lee(d, 'a.txt')).toBe('cambio\n')
    expect(e.stashes).toBe(1)
    S.descartar(d, {})
    e = S.usarStash(d, { indice: '0' }, 'pop')
    expect(e.stashes).toBe(0)
    expect(existsSync(join(d, 'n.txt'))).toBe(true)
    S.guardarStash(d, {})
    expect(S.usarStash(d, { indice: 0 }, 'drop').stashes).toBe(0)
    expect(() => S.usarStash(d, { indice: 3 }, 'apply')).toThrow()
    expect(() => S.usarStash(d, { indice: '0; rm -rf' }, 'apply')).toThrow()
    expect(() => S.guardarStash(d, {})).toThrow()
  })
})

describe('gráfico, commits y línea de tiempo', () => {
  it('carriles como VS Code, refs con colores, páginas, estadísticas', () => {
    const d = repo({ 'a.txt': '1\n' })
    const origen = join(casa, `origen${++n}.git`)
    git(casa, 'init', '-q', '--bare', '-b', 'main', origen)
    git(d, 'remote', 'add', 'origin', origen)
    git(d, 'push', '-q', '-u', 'origin', 'main')
    git(d, 'switch', '-q', '-c', 'tema')
    pon(d, 't.txt', 't\n')
    git(d, 'add', '-A')
    git(d, 'commit', '-qm', 'Tema')
    git(d, 'switch', '-q', 'main')
    pon(d, 'a.txt', '1\n2\n')
    git(d, 'commit', '-qam', 'Dos')
    git(d, 'merge', '-q', '--no-edit', '--no-ff', 'tema')
    git(d, 'tag', 'v1')
    // un punto de regreso no aparece en el gráfico
    guardarVersion(join(d, '..'), d.split('/').pop()!, 'punto')
    const gr = S.grafico(d, { ver: 'todas' })
    expect(gr.nodos.map((x) => x.asunto)).toEqual(["Merge branch 'tema'", 'Tema', 'Dos', 'Primero'])
    expect(gr.actual).toMatchObject({ id: 'refs/heads/main', nombre: 'main' })
    expect(gr.remota).toMatchObject({ id: 'refs/remotes/origin/main', nombre: 'origin/main' })
    const [m, t, dos, uno] = gr.nodos
    expect(m!.tipo).toBe('fusion')
    expect(m!.refs.map((r) => [r.id, r.tipo, r.actual])).toEqual([['refs/heads/main', 'local', true], ['refs/tags/v1', 'etiqueta', false]])
    expect(m!.refs[0]!.color).toBe('scmGraph.historyItemRefColor')
    expect(m!.entrada).toEqual([])
    expect(m!.salida.map((c) => c.id)).toEqual(m!.padres)
    expect(m!.salida[0]!.color).toBe('scmGraph.historyItemRefColor')
    expect(t!.refs.map((r) => r.nombre)).toEqual(['tema'])
    expect(uno!.refs.find((r) => r.nombre === 'origin/main')?.color).toBe('scmGraph.historyItemRemoteRefColor')
    expect(dos).toMatchObject({ archivos: 1, mas: 1, menos: 0 })
    expect(gr.nodos.every((x) => !x.refs.some((r) => r.id.startsWith('refs/puzel')))).toBe(true)
    // las páginas traen los mismos carriles que de una vez
    const p1 = S.grafico(d, { ver: 'todas', cuantos: 2 })
    const p2 = S.grafico(d, { ver: 'todas', cuantos: 2, desde: 2 })
    expect(p1.hayMas).toBe(true)
    expect(p2.hayMas).toBe(false)
    expect([...p1.nodos, ...p2.nodos].map((x) => [x.hash, x.entrada, x.salida])).toEqual(gr.nodos.map((x) => [x.hash, x.entrada, x.salida]))
    // auto: solo HEAD y la remota (aquí todo es alcanzable igual); una lista de refs
    expect(S.grafico(d, {}).nodos).toHaveLength(4)
    expect(S.grafico(d, { ver: 'refs/heads/tema' }).nodos.map((x) => x.asunto)).toEqual(['Tema', 'Primero'])
    expect(() => S.grafico(d, { ver: '--output=x' })).toThrow()
    // detalle, comparar y diferencia de un commit
    const det = S.detalleCommit(d, { hash: dos!.hash })
    expect(det).toMatchObject({ mensaje: 'Dos', archivos: [{ ruta: 'a.txt', letra: 'M', mas: 1, menos: 0 }], mas: 1, menos: 0 })
    expect(S.detalleCommit(d, { hash: uno!.hash }).archivos).toEqual([{ ruta: 'a.txt', letra: 'A', mas: 1, menos: 0 }])
    expect(S.comparar(d, { desde: uno!.hash, hasta: m!.hash }).archivos.map((a) => a.ruta)).toEqual(['a.txt', 't.txt'])
    expect(S.diferenciaDe(d, { ruta: 'a.txt', commit: dos!.hash })).toMatchObject({ lado: 'commit', original: '1\n', modificado: '1\n2\n', tituloOriginal: `a.txt (${dos!.corto}^)`, tituloModificado: `a.txt (${dos!.corto})` })
    expect(S.diferenciaDe(d, { ruta: 'a.txt', desde: uno!.hash, hasta: m!.hash })).toMatchObject({ lado: 'comparar', mas: 1 })
    expect(() => S.detalleCommit(d, { hash: 'HEAD' })).toThrow()
    expect(() => S.detalleCommit(d, { hash: 'f'.repeat(40) })).toThrow()
  })

  it('carriles: rama que sale y vuelve, colores que rotan', () => {
    const filas = [
      { hash: 'm', padres: ['a', 'b'], refs: [] },
      { hash: 'b', padres: ['a'], refs: [] },
      { hash: 'a', padres: [], refs: [] },
    ]
    const cs = S.carriles(filas, new Map())
    expect(cs[0]).toEqual({ entrada: [], salida: [{ id: 'a', color: 'scmGraph.foreground1' }, { id: 'b', color: 'scmGraph.foreground2' }] })
    expect(cs[1]).toEqual({ entrada: cs[0]!.salida, salida: [{ id: 'a', color: 'scmGraph.foreground1' }, { id: 'a', color: 'scmGraph.foreground2' }] })
    expect(cs[2]!.salida).toEqual([])
  })

  it('línea de tiempo: commits (siguiendo renombres) y puntos locales juntos; blame', () => {
    const d = repo({ 'viejo.txt': 'uno\n' })
    git(d, 'mv', 'viejo.txt', 'nuevo.txt')
    git(d, 'commit', '-qm', 'Renombrado')
    pon(d, 'nuevo.txt', 'uno\ndos\n')
    git(d, 'commit', '-qam', 'Dos')
    pon(d, 'nuevo.txt', 'uno\ndos\ntres\n')
    const puntos = [{ id: 'f'.repeat(40), cuando: '2999-01-01T00:00:00Z', texto: 'Cambios de Chat', quien: 'Chat', foto: false, archivos: [{ ruta: 'nuevo.txt', mas: 1, menos: 0 }] }, { id: 'e'.repeat(40), cuando: '2000-01-01T00:00:00Z', texto: 'Otro', archivos: ['otro.txt'] }]
    const l = S.lineaDeTiempo(d, { ruta: 'nuevo.txt' }, () => puntos)
    expect(l.elementos.map((e) => [e.fuente, e.titulo, e.ruta])).toEqual([['local', 'Cambios de Chat', 'nuevo.txt'], ['git', 'Dos', 'nuevo.txt'], ['git', 'Renombrado', 'nuevo.txt'], ['git', 'Primero', 'viejo.txt']])
    expect(l.elementos[0]).toMatchObject({ autor: 'Chat', mas: 1, menos: 0 })
    expect(l.elementos[1]).toMatchObject({ autor: 'Ana', mas: 1, menos: 0 })
    expect(l.elementos[1]!.padre).toBe(git(d, 'rev-parse', 'HEAD~1'))
    expect(S.lineaDeTiempo(d, { ruta: 'nuevo.txt', fuentes: 'git', cuantos: '1' }, () => puntos)).toMatchObject({ elementos: [{ titulo: 'Dos' }], hayMas: true })
    const b = S.blame(d, { ruta: 'nuevo.txt' }).lineas
    expect(b.map((x) => [x.linea, x.autor, x.sinConfirmar])).toEqual([[1, 'Ana', false], [2, 'Ana', false], [3, expect.any(String), true]])
    expect(b[0]!.asunto).toBe('Primero')
  })
})

describe('otros', () => {
  it('ignorar: agrega al .gitignore sin repetir; internos no', () => {
    const d = repo()
    pon(d, 'log/x.log', 'x\n')
    pon(d, '#raro.txt', 'x\n')
    let e = S.ignorar(d, { rutas: ['log/x.log', '#raro.txt'] })
    S.ignorar(d, { rutas: ['log/x.log'] })
    expect(lee(d, '.gitignore')).toBe('/log/x.log\n/\\#raro.txt\n')
    e = S.estadoScm(d)
    expect(rutas(e.grupos.sinSeguir)).toEqual(['.gitignore'])
    expect(() => S.ignorar(d, { rutas: ['.claude/x'] })).toThrow()
    expect(() => S.ignorar(d, { rutas: ['../x'] })).toThrow()
  })
})

describe('puntos de regreso sin internos', () => {
  it('no guarda internos, los oculta de los puntos viejos y volver no los pisa', () => {
    const raiz = join(casa, `taller${++n}`)
    const d = join(raiz, 'app')
    mkdirSync(d, { recursive: true })
    git(d, 'init', '-q', '-b', 'main')
    pon(d, 'a.txt', 'uno\n')
    git(d, 'add', '-A')
    git(d, 'commit', '-qm', 'Primero')
    const primero = guardarVersion(raiz, 'app', 'Primero')
    // un punto «viejo» con un interno adentro (como los de antes del cambio)
    pon(d, '.claude/settings.json', '{"viejo":true}\n')
    pon(d, 'a.txt', 'dos\n')
    const ind = join(raiz, '.puzel', 'versiones', 'app', 'indice')
    const env = { ...process.env, GIT_INDEX_FILE: ind }
    spawnSync('git', ['add', '-f', '.claude/settings.json', 'a.txt'], { cwd: d, env })
    const arbol = spawnSync('git', ['write-tree'], { cwd: d, env, encoding: 'utf8' }).stdout.trim()
    const viejo = spawnSync('git', ['commit-tree', arbol, '-p', primero.id, '-m', 'Viejo'], { cwd: d, env, encoding: 'utf8' }).stdout.trim()
    git(d, 'update-ref', 'refs/puzel/puntos', viejo)
    expect(git(d, 'ls-tree', '-r', '--name-only', viejo)).toContain('.claude/settings.json')
    expect(versiones(raiz, 'app')[0]).toMatchObject({ texto: 'Viejo', archivos: ['a.txt'] })
    // uno nuevo ya no los guarda
    pon(d, '.claude/settings.json', '{"ahora":true}\n')
    pon(d, 'opencode.json', '{}\n')
    pon(d, 'a.txt', 'tres\n')
    const nuevo = guardarVersion(raiz, 'app', 'Nuevo')
    expect(git(d, 'ls-tree', '-r', '--name-only', nuevo.id).split('\n')).toEqual(['a.txt'])
    // volver al viejo trae a.txt de entonces, pero no pisa lo de la IA
    volverA(raiz, 'app', viejo)
    expect(lee(d, 'a.txt')).toBe('dos\n')
    expect(lee(d, '.claude/settings.json')).toBe('{"ahora":true}\n')
    expect(existsSync(join(d, 'opencode.json'))).toBe(true)
  })
})

describe('rutas del taller', () => {
  it('scm/* responde con el contrato, guarda un punto antes de descartar y rechaza lo malo', async () => {
    const raiz = join(casa, `taller${++n}`)
    const d = join(raiz, 'tienda')
    pon(d, '.puzel/taller.json', JSON.stringify({ nombre: 'Tienda', tipo: 'pagina', fase: 'lista', hecha: true }))
    pon(d, 'src/page.tsx', 'hola\nmundo\n')
    git(d, 'init', '-q', '-b', 'main')
    git(d, 'add', 'src')
    git(d, 'commit', '-qm', 'Primero')
    const t = new Taller(raiz, ['node', 'x', 'mcp'])
    const { url, llave, server } = await servirTaller(t)
    const pedir = async (ruta: string, body?: object) => {
      const r = await fetch(url + ruta, { method: body ? 'POST' : 'GET', headers: { 'x-puzel-llave': llave }, body: body && JSON.stringify(body) })
      return { s: r.status, j: (await r.json()) as any }
    }
    try {
      pon(d, 'src/page.tsx', 'hola\nmundo\nnuevo\n')
      let r = await pedir('/apps/tienda/scm/estado')
      expect(r.s).toBe(200)
      expect(r.j.grupos.arbol.map((c: any) => c.ruta)).toEqual(['src/page.tsx'])
      expect(r.j.grupos.sinSeguir.every((c: any) => c.interno)).toBe(true)
      r = await pedir('/apps/tienda/scm/diferencia?ruta=src%2Fpage.tsx&lado=arbol')
      expect(r.j).toMatchObject({ mas: 1, bloques: [{ antesDesde: 3, antesHasta: 3, despuesDesde: 3, despuesHasta: 4 }] })
      r = await pedir('/apps/tienda/scm/almacenar-bloque', { ruta: 'src/page.tsx', bloques: r.j.bloques, huella: r.j.huella })
      expect(r.j.grupos.indice.map((c: any) => c.ruta)).toEqual(['src/page.tsx'])
      r = await pedir('/apps/tienda/scm/confirmar', { mensaje: 'Nuevo renglón' })
      expect(r.j.head.asunto).toBe('Nuevo renglón')
      pon(d, 'src/page.tsx', 'roto\n')
      const antesDe = versiones(raiz, 'tienda').length
      r = await pedir('/apps/tienda/scm/descartar', { rutas: ['src/page.tsx'] })
      expect(r.s).toBe(200)
      expect(lee(d, 'src/page.tsx')).toBe('hola\nmundo\nnuevo\n')
      const vs = versiones(raiz, 'tienda')
      expect(vs.length).toBeGreaterThan(antesDe)
      expect(vs[0]).toMatchObject({ quien: 'Tú', archivos: ['src/page.tsx'] })
      // la diferencia de ese punto y la línea de tiempo con los dos mundos
      r = await pedir(`/apps/tienda/scm/diferencia?ruta=src%2Fpage.tsx&punto=${vs[0]!.id}`)
      expect(r.j).toMatchObject({ lado: 'punto', modificado: 'roto\n' })
      r = await pedir('/apps/tienda/scm/linea-tiempo?ruta=src%2Fpage.tsx')
      expect(new Set(r.j.elementos.map((e: any) => e.fuente))).toEqual(new Set(['git', 'local']))
      r = await pedir('/apps/tienda/scm/grafico')
      expect(r.j.nodos.map((x: any) => x.asunto)).toEqual(['Nuevo renglón', 'Primero'])
      expect((await pedir('/apps/tienda/scm/ramas')).j.actual).toBe('main')
      expect((await pedir('/apps/tienda/scm/salida')).j.texto).toContain('git commit')
      expect((await pedir('/apps/tienda/scm/puntos')).j.puntos.length).toBeGreaterThan(0)
      expect((await pedir('/apps/tienda/scm/diferencia?ruta=..%2F..%2Fetc%2Fpasswd')).s).toBe(400)
      expect((await pedir('/apps/tienda/scm/commit?hash=--all')).s).toBe(400)
      expect((await pedir('/apps/tienda/scm/no-existe')).s).toBe(400)
      expect((await pedir('/apps/tienda/scm/rama-crear', { nombre: '--orphan' })).s).toBe(400)
      expect((await pedir('/apps/otra/scm/estado')).s).toBe(400)
    } finally {
      server.close()
      await t.cerrarTodo()
    }
  })
})

describe('correr', () => {
  it('con entrada por stdin, en texto y en bytes', async () => {
    const { correr } = await import('../src/git')
    const d = repo()
    const h = correr(d, ['hash-object', '-w', '--stdin'], { entrada: 'ñandú\n' }).out.trim()
    expect(h).toMatch(/^[0-9a-f]{40}$/)
    const b = correr(d, ['cat-file', 'blob', h], { bytes: true })
    expect(b.bytes?.toString('utf8')).toBe('ñandú\n')
    expect(correr(d, ['cat-file', 'blob', h], { entrada: 'x', bytes: true }).bytes?.length).toBe(Buffer.byteLength('ñandú\n'))
    expect(correr(d, ['cat-file', 'blob', h]).out).toBe('ñandú\n')
  })
})

describe('lo borrado se puede recuperar', () => {
  it('una rama borrada a la fuerza y un stash quitado quedan anotados, escondidos y vuelven con «Recuperar»', () => {
    const d = repo()
    git(d, 'checkout', '-qb', 'idea')
    pon(d, 'a.txt', 'idea sin juntar\n')
    git(d, 'commit', '-qam', 'Idea')
    const hIdea = git(d, 'rev-parse', 'HEAD')
    git(d, 'checkout', '-q', 'main')
    expect(() => S.borrarRama(d, { nombre: 'idea' })).toThrow()
    S.borrarRama(d, { nombre: 'idea', forzar: true })
    pon(d, 'a.txt', 'a medias\n')
    S.guardarStash(d, { mensaje: 'mi prueba' })
    const hStash = S.stashes(d).stashes[0]!.hash
    expect(S.usarStash(d, { indice: 0 }, 'drop').stashes).toBe(0)
    const bs = S.borrados(d)
    expect(bs.map((b) => [b.tipo, b.nombre, b.hash])).toEqual([['stash', 'stash@{0}', hStash], ['rama', 'idea', hIdea]])
    // colgados de una referencia escondida: git gc no los barre, y no salen en las ramas ni en el gráfico
    expect(git(d, 'for-each-ref', '--format=%(objectname)', 'refs/puzel/borrados/').split('\n').sort()).toEqual([hIdea, hStash].sort())
    expect(S.ramas(d, {}).ramas.map((r) => r.nombre)).toEqual(['main'])
    expect(S.grafico(d, { ver: 'todas' }).nodos.map((x) => x.hash)).not.toContain(hIdea)
    // recuperar
    let e = S.recuperar(d, { id: bs[1]!.id })
    expect(git(d, 'rev-parse', 'refs/heads/idea')).toBe(hIdea)
    e = S.recuperar(d, { id: bs[0]!.id })
    expect(e.stashes).toBe(1)
    expect(S.stashes(d).stashes[0]).toMatchObject({ hash: hStash, mensaje: 'mi prueba', rama: 'main' })
    expect(S.borrados(d)).toEqual([])
    expect(git(d, 'for-each-ref', 'refs/puzel/borrados/')).toBe('')
    // lo que no existe o no se puede, error
    expect(() => S.recuperar(d, { id: bs[0]!.id })).toThrow()
    expect(() => S.recuperar(d, { id: '../../x' })).toThrow()
    // con una rama del mismo nombre ya creada no se pisa
    S.borrarRama(d, { nombre: 'idea', forzar: true })
    git(d, 'branch', 'idea')
    expect(() => S.recuperar(d, { id: S.borrados(d)[0]!.id })).toThrow()
    // un registro manoseado no hace correr nada raro
    writeFileSync(join(d, '.git', 'puzel-borrados.json'), JSON.stringify([{ id: 'x1-abcdef', tipo: 'rama', nombre: '--help', mensaje: '', hash: hIdea, cuando: '' }]))
    expect(() => S.recuperar(d, { id: 'x1-abcdef' })).toThrow()
  })
})
