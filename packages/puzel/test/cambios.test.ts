import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { agregarRemoto, archivosDe, bajar, borrarRama, cambiarRama, deshacerCommit, descartar, diferencia, estado, guardarCambios, historial, preparar, quitar, resolver, salidaDe, stash, subir } from '../src/cambios'
import { crearRepositorio } from '../src/copia'
import { asegurarRepo, deshacerSolo, guardarCopia, guardarVersion, REF, versiones, volverA } from '../src/versiones'

const casa = mkdtempSync(join(tmpdir(), 'puzel-cambios-'))
const antes = { HOME: process.env.HOME, PATH: process.env.PATH, XDG: process.env.XDG_CONFIG_HOME }
const git = (dir: string, ...a: string[]) => {
  const r = spawnSync('git', a, { cwd: dir, encoding: 'utf8' })
  if (r.status !== 0) throw new Error(r.stderr)
  return r.stdout.trim()
}
const pon = (d: string, f: string, t: string) => (mkdirSync(join(d, f, '..'), { recursive: true }), writeFileSync(join(d, f), t))
beforeAll(() => {
  // un HOME de mentira, con el nombre de la persona en su Git
  process.env.HOME = casa
  delete process.env.XDG_CONFIG_HOME
  writeFileSync(join(casa, '.gitconfig'), '[user]\n\tname = Ana\n\temail = ana@example.com\n[init]\n\tdefaultBranch = main\n')
})
afterAll(() => {
  process.env.HOME = antes.HOME!
  process.env.PATH = antes.PATH!
  if (antes.XDG) process.env.XDG_CONFIG_HOME = antes.XDG
  rmSync(casa, { recursive: true, force: true })
})

it('los puntos de regreso no tocan las ramas, el índice ni el estado de tu Git, y deshacer quita solo un cambio', () => {
  const raiz = join(casa, 'Puzel1')
  const d = join(raiz, 'tienda')
  pon(d, 'a.txt', 'uno\ndos\ntres\n')
  pon(d, 'b.txt', 'hola\n')
  pon(d, '.gitignore', '.puzel/\n')
  git(d, 'init', '-q')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'Mío')
  const head = git(d, 'rev-parse', 'HEAD')
  // algo a medio preparar en tu índice: tiene que seguir ahí
  pon(d, 'b.txt', 'hola\npreparado\n')
  git(d, 'add', 'b.txt')
  guardarVersion(raiz, 'tienda', 'Así estaba')
  pon(d, 'a.txt', 'uno\nDOS del chat\ntres\n')
  const statusAntes = git(d, 'status', '--porcelain')
  const chat = guardarVersion(raiz, 'tienda', 'Cambié el renglón dos', undefined, 'Chat')
  pon(d, 'c.txt', 'nuevo de afuera\n')
  guardarVersion(raiz, 'tienda', 'Cambios de Afuera', undefined, 'Afuera')
  pon(d, 'c.txt', 'nuevo de afuera\n')
  expect(git(d, 'rev-parse', 'HEAD')).toBe(head)
  expect(git(d, 'log', '--format=%s')).toBe('Mío')
  expect(git(d, 'branch', '--format=%(refname:short)')).toBe('main')
  expect(git(d, 'diff', '--cached', '--name-only')).toBe('b.txt')
  expect(git(d, 'status', '--porcelain')).toBe(`${statusAntes}\n?? c.txt`)
  expect(git(d, 'rev-list', '--count', REF)).toBe('3')
  const vs = versiones(raiz, 'tienda')
  expect(vs[0]).toMatchObject({ quien: 'Afuera', archivos: ['c.txt'] })
  expect(vs[1]).toMatchObject({ id: chat.id, quien: 'Chat', archivos: ['a.txt'] })
  // se quita lo del chat; lo de afuera queda, y tu Git sigue igual
  expect(deshacerSolo(raiz, 'tienda', chat.id).ok).toBe(true)
  expect(readFileSync(join(d, 'a.txt'), 'utf8')).toBe('uno\ndos\ntres\n')
  expect(readFileSync(join(d, 'c.txt'), 'utf8')).toBe('nuevo de afuera\n')
  expect(git(d, 'rev-parse', 'HEAD')).toBe(head)
  expect(git(d, 'diff', '--cached', '--name-only')).toBe('b.txt')
  // choque: no se toca nada
  pon(d, 'c.txt', 'cambio 1\n')
  const uno = guardarVersion(raiz, 'tienda', 'uno', undefined, 'Tú')
  pon(d, 'c.txt', 'cambio 2\n')
  guardarVersion(raiz, 'tienda', 'dos', undefined, 'Afuera')
  expect(deshacerSolo(raiz, 'tienda', uno.id)).toEqual({ ok: false, choques: ['c.txt'] })
  expect(readFileSync(join(d, 'c.txt'), 'utf8')).toBe('cambio 2\n')
  // volver a un momento: solo los archivos, nunca HEAD
  volverA(raiz, 'tienda', chat.id)
  expect(readFileSync(join(d, 'a.txt'), 'utf8')).toBe('uno\nDOS del chat\ntres\n')
  expect(git(d, 'rev-parse', 'HEAD')).toBe(head)
})

it('crea el Git si no hay, con tu nombre, sin datos ni claves, y trae una sola vez las versiones de antes', () => {
  const raiz = join(casa, 'Puzel2')
  const d = join(raiz, 'notas')
  pon(d, 'index.html', 'hola')
  pon(d, '.env', 'CLAVE=1')
  pon(d, 'datos/app.db', 'x')
  pon(d, 'node_modules/x/i.js', 'x')
  pon(d, '.puzel/taller.json', '{}')
  // las versiones de antes, en el Git escondido de Puzel
  const viejo = join(raiz, '.puzel', 'versiones', 'notas', 'git')
  mkdirSync(viejo, { recursive: true })
  const env = { ...process.env, GIT_DIR: viejo, GIT_WORK_TREE: d }
  const v = (...a: string[]) => spawnSync('git', a, { env, encoding: 'utf8' }).stdout.trim()
  v('init', '-q')
  v('add', 'index.html')
  v('-c', 'user.name=Puzel', '-c', 'user.email=p@l', 'commit', '-qm', '[Chat] La de antes')
  const vieja = v('rev-parse', 'HEAD')
  writeFileSync(join(raiz, '.puzel', 'versiones', 'notas', `${vieja}-computador.png`), 'foto')
  const nueva = guardarVersion(raiz, 'notas', 'Después')
  expect(git(d, 'log', '--format=%an|%s')).toBe('Ana|Así empezó')
  expect(git(d, 'ls-files').split('\n')).toEqual(['index.html'])
  expect(git(d, 'status', '--porcelain')).toBe('')
  const vs = versiones(raiz, 'notas')
  expect(vs.map((x) => x.id)).toContain(vieja)
  expect(vs.find((x) => x.id === vieja)).toMatchObject({ quien: 'Chat', foto: true })
  expect(nueva.id === vieja || vs[0]!.id === nueva.id).toBe(true)
  // no se importa dos veces
  git(d, 'update-ref', '-d', REF)
  guardarVersion(raiz, 'notas', 'Otra')
  expect(versiones(raiz, 'notas').map((x) => x.id)).not.toContain(vieja)
})

it('el panel: estado, diferencia, commit de lo elegido, ramas, subir y bajar con un remoto', () => {
  const d = join(casa, 'mia')
  pon(d, 'a.txt', 'uno\n')
  git(d, 'init', '-q')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'primero')
  pon(d, 'a.txt', 'uno\ndos\n')
  pon(d, 'nuevo.txt', 'n\n')
  pon(d, '.env', 'CLAVE=secreta')
  pon(d, '.puzel/x.json', '{}')
  const e = estado(d)
  expect(e).toMatchObject({ repo: true, rama: 'main', remoto: null, sinSubir: 1, upstream: null })
  expect(e.archivos.map((a) => [a.ruta, a.tipo, a.secreto])).toEqual([['.env', 'nuevo', true], ['a.txt', 'cambiado', false], ['nuevo.txt', 'nuevo', false]])
  expect(diferencia(d, 'a.txt')).toMatchObject({ antes: 'uno\n', despues: 'uno\ndos\n', binario: false })
  expect(() => diferencia(d, '../../etc/passwd')).toThrow('no está en la lista')
  expect(() => guardarCambios(d, { mensaje: 'x', archivos: ['.env'] })).toThrow('datos o claves')
  expect(() => guardarCambios(d, { mensaje: ' ' })).toThrow('qué cambiaste')
  guardarCambios(d, { mensaje: 'Solo a', archivos: ['a.txt'] })
  expect(git(d, 'log', '-1', '--format=%an|%s|', '--name-only')).toBe('Ana|Solo a|\n\na.txt')
  expect(estado(d).archivos.map((a) => a.ruta)).toEqual(['.env', 'nuevo.txt'])
  // todos: menos el .env
  guardarCambios(d, { mensaje: 'Lo demás' })
  expect(estado(d).archivos.map((a) => a.ruta)).toEqual(['.env'])
  expect(git(d, 'ls-files').split('\n')).toEqual(['a.txt', 'nuevo.txt'])
  // ramas: nombres raros no, y con cambios sin guardar no se cambia
  for (const malo of ['--force', 'a..b', 'x y', '-c', 'rama;rm -rf', 'HEAD', 'a.lock', '']) expect(() => cambiarRama(d, { nombre: malo, crear: true })).toThrow('no sirve')
  cambiarRama(d, { nombre: 'prueba', crear: true })
  expect(estado(d).rama).toBe('prueba')
  pon(d, 'a.txt', 'tocado en prueba\n')
  guardarCambios(d, { mensaje: 'En prueba', archivos: ['a.txt'] })
  pon(d, 'a.txt', 'tocado\n')
  expect(() => cambiarRama(d, { nombre: 'main' })).toThrow('pisaría')
  pon(d, 'a.txt', 'tocado en prueba\n')
  cambiarRama(d, { nombre: 'main' })
  expect(() => borrarRama(d, { nombre: 'prueba' })).toThrow('no están en ninguna otra')
  expect(() => borrarRama(d, { nombre: 'main' })).toThrow('en la que estás')
  // subir a un remoto
  expect(() => subir(d)).toThrow('Publicar en GitHub')
  expect(() => agregarRemoto(d, { nombre: 'origin', url: 'ext::sh -c touch% /tmp/x' })).toThrow('no sirve')
  expect(() => agregarRemoto(d, { nombre: '-x', url: 'https://github.com/a/b.git' })).toThrow('no sirve')
  const remoto = join(casa, 'remoto.git')
  git(casa, 'init', '-q', '--bare', remoto)
  git(d, 'remote', 'add', 'origin', remoto)
  expect(estado(d).sinSubir).toBe(3)
  const s = subir(d)
  expect(s).toMatchObject({ upstream: 'origin/main', adelante: 0, sinSubir: 0 })
  expect(git(remoto, 'log', '--format=%s', 'main')).toBe('Lo demás\nSolo a\nprimero')
  expect(spawnSync('git', ['--git-dir', remoto, 'rev-parse', '--verify', '-q', REF]).status).not.toBe(0)
  // otro sube algo: aquí se baja
  const otro = join(casa, 'otro')
  git(casa, 'clone', '-q', remoto, otro)
  pon(otro, 'b.txt', 'de otro\n')
  git(otro, 'add', '-A')
  git(otro, 'commit', '-qm', 'De otro')
  git(otro, 'push', '-q')
  bajar(d)
  expect(readFileSync(join(d, 'b.txt'), 'utf8')).toBe('de otro\n')
  // una clave en un commit no se sube
  expect(historial(d).map((c) => c.mensaje)).toEqual(['De otro', 'Lo demás', 'Solo a', 'primero'])
  expect(historial(d)[0]).toMatchObject({ autor: 'Ana', refs: expect.arrayContaining(['HEAD -> main', 'origin/main']) })
  expect(archivosDe(d, historial(d)[1]!.hash)).toEqual([{ ruta: 'nuevo.txt', letra: 'A' }])
  expect(salidaDe(d)).toMatch(/> git push/)
  pon(d, 'k.ts', `const k = "${['sk', 'live', 'abcdefghij0123456789'].join('_')}"`)
  guardarCambios(d, { mensaje: 'clave', archivos: ['k.ts'] })
  expect(() => subir(d)).toThrow('clave de Stripe')
})

it('preparar, quitar, descartar, commit de lo preparado, deshacer el último commit, stash y choques', () => {
  const d = join(casa, 'vs')
  pon(d, 'a.txt', 'uno\n')
  pon(d, 'b.txt', 'b\n')
  git(d, 'init', '-q')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'primero')
  pon(d, 'a.txt', 'uno\ndos\n')
  pon(d, 'b.txt', 'b2\n')
  pon(d, 'c.txt', 'nuevo\n')
  pon(d, '.env', 'X=1')
  let e = preparar(d, { rutas: ['a.txt'] })
  expect(e.preparados.map((a) => [a.ruta, a.letra])).toEqual([['a.txt', 'M']])
  expect(e.cambios.map((a) => [a.ruta, a.letra])).toEqual([['.env', 'U'], ['b.txt', 'M'], ['c.txt', 'U']])
  expect(() => preparar(d, { rutas: ['.env'] })).toThrow('claves')
  // lo preparado contra el último commit; lo de la carpeta contra lo preparado
  pon(d, 'a.txt', 'uno\ndos\ntres\n')
  expect(diferencia(d, 'a.txt', true)).toMatchObject({ antes: 'uno\n', despues: 'uno\ndos\n' })
  expect(diferencia(d, 'a.txt')).toMatchObject({ antes: 'uno\ndos\n', despues: 'uno\ndos\ntres\n' })
  // commit: solo lo preparado
  guardarCambios(d, { mensaje: 'Solo lo preparado' })
  expect(git(d, 'show', '--format=', '--name-only', 'HEAD')).toBe('a.txt')
  expect(git(d, 'show', 'HEAD:a.txt')).toBe('uno\ndos')
  e = deshacerCommit(d)
  expect(git(d, 'log', '--format=%s')).toBe('primero')
  expect(e.preparados.map((a) => a.ruta)).toEqual(['a.txt'])
  e = quitar(d, {})
  expect(e.preparados).toEqual([])
  // descartar: vuelve al último commit, y los nuevos se borran
  e = descartar(d, { rutas: ['b.txt', 'c.txt'] })
  expect(readFileSync(join(d, 'b.txt'), 'utf8')).toBe('b\n')
  expect(existsSync(join(d, 'c.txt'))).toBe(false)
  expect(() => descartar(d, { rutas: ['../afuera'] })).toThrow('no está en la lista')
  // stash: guardar aparte y sacar
  e = stash(d, { que: 'guardar', mensaje: 'a medias' })
  expect(readFileSync(join(d, 'a.txt'), 'utf8')).toBe('uno\n')
  expect(e.stashes).toBe(1)
  e = stash(d, { que: 'sacar' })
  expect(readFileSync(join(d, 'a.txt'), 'utf8')).toBe('uno\ndos\ntres\n')
  expect(e.stashes).toBe(0)
  // un choque: aceptar ambos
  guardarCambios(d, { mensaje: 'aquí', archivos: ['a.txt'] })
  git(d, 'switch', '-q', '-c', 'otra', 'HEAD~1')
  pon(d, 'a.txt', 'uno\nde la otra\n')
  git(d, 'commit', '-qam', 'otra')
  git(d, 'switch', '-q', 'main')
  spawnSync('git', ['merge', 'otra'], { cwd: d })
  e = estado(d)
  expect(e.choques.map((a) => [a.ruta, a.letra])).toEqual([['a.txt', 'C']])
  expect(() => guardarCambios(d, { mensaje: 'x' })).toThrow('choques')
  e = resolver(d, { ruta: 'a.txt', cual: 'ambos' })
  expect(readFileSync(join(d, 'a.txt'), 'utf8')).toBe('uno\ndos\ntres\nde la otra\n')
  expect(e.choques).toEqual([])
})

it('una configuración de Git con órdenes adentro no se usa, y nada se ejecuta', () => {
  const raiz = join(casa, 'Puzel3')
  const d = join(raiz, 'mala')
  pon(d, 'a.txt', 'a')
  git(d, 'init', '-q')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'x')
  const marca = join(casa, 'corrio')
  for (const [k, val] of <[string, string][]>[['core.fsmonitor', `touch ${marca}`], ['filter.x.clean', `touch ${marca}`], ['core.sshCommand', `touch ${marca}`], ['include.path', '/tmp/otra'], ['lfs.extension.x.clean', `touch ${marca}`], ['lfs.customtransfer.x.path', `touch ${marca}`], ['lfs.standalonetransferagent', 'x']]) {
    git(d, 'config', k, val)
    pon(d, '.gitattributes', '* filter=x\n')
    expect(() => estado(d)).toThrow('ejecuten programas')
    expect(() => guardarVersion(raiz, 'mala', 'y')).toThrow('ejecuten programas')
    git(d, 'config', '--unset', k)
  }
  expect(existsSync(marca)).toBe(false)
})

it('«Guardar en GitHub»: crea el repositorio privado, lo conecta y sube la rama', () => {
  const t = join(casa, 'gh')
  mkdirSync(join(t, 'bin'), { recursive: true })
  writeFileSync(join(t, 'bin', 'gh'), `#!/bin/bash
case "$1 $2" in
  "auth status") echo "  ✓ Logged in to github.com account ana (x)
  - Active account: true" ;;
  "auth token") echo "tok" ;;
  "auth setup-git") echo ok > ${t}/setup ;;
  "repo view") [ -f ${t}/creado ] || exit 1; echo '{"name":"x","visibility":"PRIVATE"}' ;;
  "repo create") echo "$4" > ${t}/creado ;;
esac
`)
  chmodSync(join(t, 'bin', 'gh'), 0o755)
  process.env.PATH = `${t}/bin:${antes.PATH}`
  const d = join(casa, 'sola')
  pon(d, 'a.txt', 'a')
  git(d, 'init', '-q')
  git(d, 'add', '-A')
  git(d, 'commit', '-qm', 'x')
  const remoto = join(t, 'r.git')
  git(casa, 'init', '-q', '--bare', remoto)
  expect(crearRepositorio(d, { usuario: 'ana', nombre: 'Mi Tienda', remoto })).toEqual({ repo: 'ana/mi-tienda', url: 'https://github.com/ana/mi-tienda' })
  expect(readFileSync(join(t, 'creado'), 'utf8').trim()).toBe('--private')
  expect(existsSync(join(t, 'setup'))).toBe(true)
  expect(estado(d)).toMatchObject({ remoto, upstream: 'origin/main', sinSubir: 0 })
  expect(() => crearRepositorio(d, { usuario: 'ana', nombre: 'otra', remoto })).toThrow('ya está conectada')
})

it('una app copiada queda con su primer guardado «Copia de dueño/repo» y el panel en 0 cambios', () => {
  const raiz = join(casa, 'PuzelCopia')
  // copia nueva, sin Git todavía
  const d = join(raiz, 'nueva')
  pon(d, 'index.html', 'hola')
  pon(d, 'src/main.ts', 'x')
  pon(d, '.env', 'CLAVE=1')
  pon(d, '.puzel/taller.json', '{}')
  expect(guardarCopia(raiz, 'nueva', 'dueno/repo')).toBe(true)
  expect(git(d, 'log', '--format=%an|%s')).toBe('Ana|Copia de dueno/repo')
  expect(estado(d).archivos).toEqual([])
  expect(estado(d).cambios.filter((a) => !a.secreto)).toEqual([])
  expect(git(d, 'ls-files')).not.toContain('.env')
  // una ya copiada que quedó con el «Así empezó» vacío (se abrió el panel mientras se copiaba): se arregla una vez
  const v = join(raiz, 'vieja')
  pon(v, '.puzel/taller.json', '{}')
  asegurarRepo(raiz, 'vieja')
  pon(v, 'index.html', 'hola')
  pon(v, 'a/b.ts', 'x')
  expect(estado(v).archivos.length).toBe(2)
  expect(guardarCopia(raiz, 'vieja', 'dueno/otra')).toBe(true)
  expect(git(v, 'log', '--format=%s')).toBe('Copia de dueno/otra\nAsí empezó')
  expect(estado(v).archivos).toEqual([])
  expect(git(v, 'branch', '--show-current')).toBe('main')
  // si la persona ya guardó lo suyo, no se toca
  pon(v, 'index.html', 'cambiado')
  expect(guardarCopia(raiz, 'vieja', 'dueno/otra')).toBe(false)
  expect(git(v, 'rev-list', '--count', 'HEAD')).toBe('2')
  expect(estado(v).archivos.map((a) => a.ruta)).toEqual(['index.html'])
})
