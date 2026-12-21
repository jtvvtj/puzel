import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'

const raiz = mkdtempSync(join(tmpdir(), 'puzel-hechas-'))
const fila = (r: string, x: Record<string, unknown>) => ({ id: r.replace('/', '__'), r, d: `La app ${r}`, h: null, k: 'app', p: ['web'], c: [], s: [], l: 'MIT', st: 100, sc: 60, t: 'T1', pu: '2026-12-01', sha: null, lang: 'TypeScript', ...x })
let H: typeof import('../src/hechas')
const antes = process.env.PUZEL_TGH_ROOT
beforeAll(async () => {
  mkdirSync(join(raiz, 'data', 'apps'), { recursive: true })
  writeFileSync(join(raiz, 'data', 'apps', 'index.json'), JSON.stringify({ rows: [
    fila('a/tienda', { c: ['ecommerce'], sc: 70 }),
    fila('b/odoo', { c: ['erp', 'crm-erp'], l: 'LGPL-3.0', lang: 'Python', sc: 80 }),
    fila('c/ghidra', { c: ['ingenieria-inversa'], l: 'Apache-2.0', lang: 'Java' }),
    fila('d/esp', { c: ['electronica'], l: 'NOASSERTION', lang: 'C' }),
    fila('e/juego-viejo', { c: ['games'] }),
    fila('f/juego', { c: ['juegos'] }),
    fila('g/sin-licencia', { l: null }),
    fila('h/base-de-datos', { c: ['programas-base', 'terminal'], l: 'BSD-3-Clause', lang: 'C', es: 'Base de datos en memoria, muy rápida.' }),
  ] }))
  writeFileSync(join(raiz, 'data', 'apps', 'bases.json'), JSON.stringify({ 'a/tienda': { forma: 'next-app', carpeta: '' } }))
  process.env.PUZEL_TGH_ROOT = raiz
  H = await import('../src/hechas')
})
afterAll(() => {
  process.env.PUZEL_TGH_ROOT = antes
  rmSync(raiz, { recursive: true, force: true })
})

it('cada base dice su camino: las que Puzel conecta van primero, las demás se abren tal como vienen', () => {
  const { apps, total } = H.hechas()
  expect(total).toBe(7)
  expect(apps[0]).toMatchObject({ repo: 'a/tienda', camino: 'conecta', permiso: 'libre' })
  expect(apps.slice(1).every((a) => a.camino === 'abre')).toBe(true)
  // sin licencia no se ofrece
  expect(apps.some((a) => a.repo === 'g/sin-licencia')).toBe(false)
  expect(H.hechas('', '', 0, 'conecta').apps.map((a) => a.repo)).toEqual(['a/tienda'])
  expect(H.hechas('', '', 0, 'abre').total).toBe(6)
})

it('filtra por las categorías nuevas y une las que se llaman igual', () => {
  expect(H.tiposHechas()).toEqual(expect.arrayContaining(['Empresa: inventario y facturas (ERP)', 'Ingeniería inversa', 'Electrónica y aparatos', 'Juegos']))
  expect(H.hechas('', 'Juegos').apps.map((a) => a.repo).sort()).toEqual(['e/juego-viejo', 'f/juego'])
  expect(H.hechas('', 'Ingeniería inversa').apps.map((a) => a.repo)).toEqual(['c/ghidra'])
})

it('licencias copyleft y raras se marcan, y electrónica e ingeniería inversa traen su aviso', () => {
  expect(H.hecha('b/odoo')).toMatchObject({ permiso: 'compartir', lenguaje: 'Python', camino: 'abre' })
  expect(H.hecha('d/esp')!.permiso).toBe('revisar')
  expect(H.hecha('d/esp')!.avisos.join(' ')).toMatch(/USB.*con tu permiso/)
  expect(H.hecha('c/ghidra')!.avisos.join(' ')).toMatch(/programas tuyos o con permiso/)
  expect(H.hecha('a/tienda')!.avisos).toEqual([])
  expect(H.hecha('g/sin-licencia')).toBeNull()
})

it('los programas de base dicen qué hacen en español y los de terminal se pueden filtrar', () => {
  expect(H.tiposHechas()).toEqual(expect.arrayContaining(['Programas de terminal', 'Programas de base (bases de datos, Git, emuladores…)']))
  expect(H.hechas('', 'Programas de terminal').apps.map((a) => a.repo)).toEqual(['h/base-de-datos'])
  expect(H.hecha('h/base-de-datos')).toMatchObject({ que: 'Base de datos en memoria, muy rápida.', queEs: true, terminal: true, camino: 'abre', permiso: 'libre' })
  // las demás siguen con lo que dicen de sí mismas
  expect(H.hecha('c/ghidra')).toMatchObject({ que: 'La app c/ghidra', queEs: false, terminal: false })
})
