import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { Taller } from '../src/taller'
import { deshacerSolo, guardarVersion, versiones } from '../src/versiones'
import { Vigia } from '../src/vigia'

const casa = mkdtempSync(join(tmpdir(), 'puzel-hist-'))
const raiz = join(casa, 'Puzel')
const mia = join(casa, 'apps', 'notas')
const antes = process.env.HOME
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms))
beforeAll(() => {
  process.env.HOME = casa
  mkdirSync(join(mia, 'src'), { recursive: true })
  writeFileSync(join(mia, 'a.txt'), 'uno\ndos\ntres\n')
  writeFileSync(join(mia, 'b.txt'), 'hola\n')
  mkdirSync(raiz, { recursive: true })
})
afterAll(() => {
  process.env.HOME = antes
  rmSync(casa, { recursive: true, force: true })
})

it('cada versión dice quién la hizo y qué archivos cambió; deshacer solo un cambio deja lo de los demás', async () => {
  const t = new Taller(raiz, ['node'])
  const { id } = t.abrirCarpeta({ ruta: mia })
  await espera(200)
  writeFileSync(join(mia, 'a.txt'), 'uno\nDOS del chat\ntres\n')
  const chat = guardarVersion(raiz, id, 'Cambié el renglón dos', undefined, 'Chat')
  writeFileSync(join(mia, 'b.txt'), 'hola\nchao de VS Code\n')
  guardarVersion(raiz, id, 'Cambios de Afuera', undefined, 'Afuera')
  const vs = versiones(raiz, id)
  expect(vs[1]).toMatchObject({ id: chat.id, quien: 'Chat', texto: 'Cambié el renglón dos', archivos: ['a.txt'] })
  expect(vs[0]).toMatchObject({ quien: 'Afuera', archivos: ['b.txt'] })
  // se quita lo del chat; lo de afuera queda
  const r = deshacerSolo(raiz, id, chat.id)
  expect(r.ok).toBe(true)
  expect(readFileSync(join(mia, 'a.txt'), 'utf8')).toBe('uno\ndos\ntres\n')
  expect(readFileSync(join(mia, 'b.txt'), 'utf8')).toBe('hola\nchao de VS Code\n')
  // si algo de después tocó los mismos renglones, no se toca nada y se dice dónde
  writeFileSync(join(mia, 'b.txt'), 'hola\nchao\n')
  const tu = guardarVersion(raiz, id, 'Tú guardaste b.txt', undefined, 'Tú')
  writeFileSync(join(mia, 'b.txt'), 'hola\nchao, otra vez cambiado\n')
  guardarVersion(raiz, id, 'Otro cambio', undefined, 'Afuera')
  const r2 = deshacerSolo(raiz, id, tu.id)
  expect(r2).toEqual({ ok: false, choques: ['b.txt'] })
  expect(readFileSync(join(mia, 'b.txt'), 'utf8')).toBe('hola\nchao, otra vez cambiado\n')
  t.vigia.cerrar()
})

it('la vigía dice quién trabajaba cuando cambió algo, o «Afuera» si no era nadie de Puzel', async () => {
  const vistos: string[] = []
  const v = new Vigia((_, q) => vistos.push(q), 300)
  const dir = mkdtempSync(join(casa, 'v-'))
  v.vigilar('x', dir, () => false)
  writeFileSync(join(dir, 'uno.txt'), '1')
  await espera(700)
  expect(v.marcar('x', 'Chat', true)).toBe(true)
  expect(v.marcar('x', 'Chat', true)).toBe(false)
  writeFileSync(join(dir, 'dos.txt'), '2')
  await espera(700)
  v.marcar('x', 'Claude Code en la terminal', true)
  expect(v.ocupada('x', 'Chat')).toEqual(['Claude Code en la terminal'])
  writeFileSync(join(dir, 'tres.txt'), '3')
  await espera(700)
  // lo que cambia en node_modules no cuenta
  mkdirSync(join(dir, 'node_modules'))
  writeFileSync(join(dir, 'node_modules', 'x.js'), '')
  await espera(700)
  expect(vistos).toEqual(['Afuera', 'Chat', 'Chat o Claude Code en la terminal'])
  v.cerrar()
})

it('la terminal avisa por carpeta, y Puzel guarda un punto de regreso antes de que la IA trabaje', async () => {
  const t = new Taller(raiz, ['node'])
  const { id } = t.abrirCarpeta({ ruta: mia })
  const n = versiones(raiz, id).length
  writeFileSync(join(mia, 'c.txt'), 'algo mío sin guardar en versiones\n')
  expect(t.actividad({ carpeta: mia, quien: 'OpenCode en la terminal', trabajando: true })).toEqual({ otras: [] })
  expect(versiones(raiz, id).length).toBe(n + 1)
  expect(versiones(raiz, id)[0]!.texto).toMatch(/antes de que trabaje OpenCode/)
  expect(t.actividad({ carpeta: mia, quien: 'Chat', trabajando: true })).toEqual({ otras: ['OpenCode en la terminal'] })
  expect(() => t.actividad({ carpeta: mia, quien: '<script>', trabajando: true })).toThrow()
  t.vigia.cerrar()
})
