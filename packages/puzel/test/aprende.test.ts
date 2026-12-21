import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { APRENDE_PATH, carpetaParaAprender, cargarAprende, leerTutoriales, primerMensaje, temas, tutorialesDe, type AprendeArchivo } from '../src/aprende'
import { Taller } from '../src/taller'

const MD = `# x
## Table of contents
* [Database](#build-your-own-database)
## Tutorials

#### Build your own \`Database\`

* [**C**: _Let's Build a Simple Database_](https://cstack.github.io/db_tutorial/)
* [**Go / Rust**: _Build Your Own Redis_](https://build-your-own.org/redis/) [video]
* [**Python**: _malo_](javascript:alert(1))

#### Uncategorized

* [**(any)**: _From NAND to Tetris_](http://nand2tetris.org/)
## Contribute
* [**C**: _no cuenta_](https://example.com/)
`

it('lee tema, título, lenguajes y enlace, y solo enlaces web', () => {
  const ts = leerTutoriales(MD)
  expect(ts).toEqual([
    { tema: 'Database', titulo: "Let's Build a Simple Database", lenguajes: ['C'], enlace: 'https://cstack.github.io/db_tutorial/', video: false },
    { tema: 'Database', titulo: 'Build Your Own Redis', lenguajes: ['Go', 'Rust'], enlace: 'https://build-your-own.org/redis/', video: true },
    { tema: 'Uncategorized', titulo: 'From NAND to Tetris', lenguajes: ['Cualquiera'], enlace: 'http://nand2tetris.org/', video: false },
  ])
  const a: AprendeArchivo = { fuente: '', licencia: 'CC0-1.0', generado: '', tutoriales: ts }
  expect(temas(a)).toEqual([
    { id: 'database', tema: 'Database', nombre: 'Tu propia base de datos', tutoriales: 2, lenguajes: ['C', 'Go', 'Rust'] },
    { id: 'uncategorized', tema: 'Uncategorized', nombre: 'Otras cosas', tutoriales: 1, lenguajes: ['Cualquiera'] },
  ])
  expect(tutorialesDe('database', 'Rust', a).map((t) => t.n)).toEqual([1])
})

it('la lista guardada trae los 31 temas y sus 383 guías, solo enlazadas', () => {
  const a = cargarAprende()
  expect(existsSync(APRENDE_PATH)).toBe(true)
  expect(a.licencia).toBe('CC0-1.0')
  expect(temas(a)).toHaveLength(31)
  expect(a.tutoriales.length).toBeGreaterThanOrEqual(380)
  for (const t of a.tutoriales) {
    expect(t.enlace).toMatch(/^https?:\/\//)
    expect(Object.keys(t).sort()).toEqual(['enlace', 'lenguajes', 'tema', 'titulo', 'video'])
  }
})

it('el primer mensaje pide guiar paso a paso sin escribirlo todo', () => {
  const m = primerMensaje({ tema: 'Database', titulo: 'Build Your Own Redis', lenguajes: ['Go', 'Rust'], enlace: 'https://build-your-own.org/redis/', video: false }, 'Rust')
  expect(m).toContain('en Rust')
  expect(m).toContain('https://build-your-own.org/redis/')
  expect(m).toMatch(/no me escribas todo/)
  expect(m).toMatch(/revisa lo que hice/)
  // en una prueba real con una IA gratis contestó con voseo («creá», «tenés»); Puzel le habla de tú a la persona
  expect(m).toMatch(/Háblame de tú/)
})

const casa = mkdtempSync(join(tmpdir(), 'puzel-aprende-'))
const antes = process.env.HOME
beforeAll(() => void (process.env.HOME = casa))
afterAll(() => {
  process.env.HOME = antes
  rmSync(casa, { recursive: true, force: true })
})

it('crea una carpeta nueva para el tema y no reusa una que ya tiene cosas', () => {
  const t = { tema: 'Database', titulo: 'x', lenguajes: ['C++'], enlace: 'https://a.b/', video: false }
  const base = join(casa, 'Puzel-abiertas')
  const a = carpetaParaAprender(t, 'C++', base)
  expect(a).toBe(join(base, 'database-cpp'))
  expect(readdirSync(a)).toEqual(['LEEME.md'])
  expect(readFileSync(join(a, 'LEEME.md'), 'utf8')).toContain('https://a.b/')
  writeFileSync(join(a, 'main.cpp'), 'int main(){}')
  expect(carpetaParaAprender(t, 'C++', base)).toBe(join(base, 'database-cpp-2'))
})

it('«Empezar» abre la carpeta como una tuya y devuelve la guía y el mensaje', async () => {
  const raiz = join(casa, 'Puzel')
  const t = new Taller(raiz, ['node'])
  const n = cargarAprende().tutoriales.findIndex((x) => x.tema === 'Git')
  const r = await t.aprender({ n, lenguaje: 'Python' })
  expect(r.abierta).toBe(true)
  expect(r.carpeta.startsWith(join(casa, 'Puzel-abiertas'))).toBe(true)
  expect(r.enlace).toBe(cargarAprende().tutoriales[n]!.enlace)
  expect(r.mensaje).toMatch(/paso a paso/)
  await expect(t.aprender({ n: 99999 })).rejects.toThrow(/Elige un tutorial/)
  await expect(t.aprender({ n: '../x' })).rejects.toThrow(/Elige un tutorial/)
  await new Promise((ok) => setTimeout(ok, 300))
})
