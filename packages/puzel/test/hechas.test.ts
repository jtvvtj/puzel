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
  writeFileSync(join(raiz, 'data', 'apps', 'vistas.json'), JSON.stringify({ v: 1, apps: { 'c/ghidra': { s: 'x', i: ['https://raw.githubusercontent.com/c/ghidra/x/shot.png'] }, 'h/base-de-datos': { s: 'x', e: '$ redis-cli ping\nPONG' }, 'f/juego': { s: 'x', e: '$ juego' } } }))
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

it('sin foto: cada app dice si tiene imagen del README, ejemplo de terminal y su tipo para la tarjeta', () => {
  expect(H.hecha('c/ghidra')).toMatchObject({ imagen: true, ejemplo: null, cat: 'ingenieria-inversa' })
  expect(H.hecha('h/base-de-datos')).toMatchObject({ imagen: false, ejemplo: '$ redis-cli ping\nPONG', cat: 'programas-base' })
  // el ejemplo solo se usa en programas de terminal
  expect(H.hecha('f/juego')).toMatchObject({ imagen: false, ejemplo: null, cat: 'juegos' })
  expect(H.imagenDelReadme('f/juego')).toBeNull()
  expect(H.imagenDelReadme('no/existe')).toBeNull()
})

it('el tipo también se puede pedir por su identificador fijo, que no cambia con el idioma', async () => {
  const { ponerIdioma, idiomaActual } = await import('../src/idioma')
  const antes = idiomaActual()
  expect(H.hechas('', 'programas-base').apps.map((a) => a.repo)).toEqual(['h/base-de-datos'])
  ponerIdioma('en')
  expect(H.hechas('', 'programas-base').apps.map((a) => a.repo)).toEqual(['h/base-de-datos'])
  expect(H.hechas('', 'Programas de base (bases de datos, Git, emuladores…)').total).toBe(0)
  ponerIdioma(antes)
})

it('la descripción sale en el idioma de la pantalla cuando está traducida', async () => {
  const { ponerIdioma } = await import('../src/idioma')
  const { readFileSync, readdirSync } = await import('node:fs')
  const { join } = await import('node:path')
  const d = join(import.meta.dirname, '..', '..', '..', 'data', 'apps', 'descripciones')
  const f = readdirSync(join(d, 'es')).filter((x) => x.endsWith('.json')).sort()[0]
  if (!f) return
  const es = JSON.parse(readFileSync(join(d, 'es', f), 'utf8')) as Record<string, string>
  const zh = JSON.parse(readFileSync(join(d, 'zh', f), 'utf8')) as Record<string, string>
  const repo = Object.keys(es).find((r) => es[r] && zh[r] && es[r] !== zh[r])!
  const { descripcionDe } = await import('../src/hechas')
  const fila = { r: repo, d: 'original' } as Parameters<typeof descripcionDe>[0]
  ponerIdioma('es')
  expect(descripcionDe(fila)).toBe(es[repo])
  ponerIdioma('zh')
  expect(descripcionDe(fila)).toBe(zh[repo])
  ponerIdioma('es')
  expect(descripcionDe({ r: 'nadie/no-existe', d: 'original' } as Parameters<typeof descripcionDe>[0])).toBe('original')
})

it('la revisión semanal: una borrada o privada se oculta, una archivada o con otra licencia lo avisa, y nada se borra del índice', () => {
  const marcas = join(raiz, 'data', 'apps', 'revision-semanal.json')
  writeFileSync(marcas, JSON.stringify({ v: 1, revisado: '2026-12-21', marcas: {
    'e__juego-viejo': { repo: 'e/juego-viejo', estados: ['no-responde'], detalle: 'no responde', desde: '2026-12-21' },
    'b__odoo': { repo: 'b/odoo', estados: ['archivado'], detalle: 'archivado', desde: '2026-12-21' },
    'c__ghidra': { repo: 'c/ghidra', estados: ['licencia'], detalle: 'licencia', licenciaAntes: 'Apache-2.0', licenciaAhora: 'AGPL-3.0', desde: '2026-12-21' },
    'raro': { repo: 'f/juego', estados: ['otra-cosa'], detalle: 'x', desde: '2026-12-21' },
  } }))
  try {
    H.olvidarHechas()
    expect(H.hechas().total).toBe(6)
    expect(H.hecha('e/juego-viejo')).toBeNull()
    expect(H.hecha('b/odoo')!.marcas).toEqual(['Su autor la dejó de mantener: ya no recibe arreglos ni mejoras. Puedes usarla igual, pero los arreglos te tocan a ti.'])
    expect(H.hecha('c/ghidra')!.marcas.join()).toMatch(/^Cambió su licencia a AGPL-3\.0/)
    // «¿La puedo usar?» ya habla de la licencia nueva
    expect(H.hecha('c/ghidra')).toMatchObject({ licencia: 'AGPL-3.0', permiso: 'compartir' })
    expect(H.hecha('f/juego')!.marcas).toEqual([])
    expect(H.hecha('a/tienda')!.marcas).toEqual([])
    // un archivo roto no rompe la lista
    writeFileSync(marcas, '{no es json')
    H.olvidarHechas()
    expect(H.hechas().total).toBe(7)
  } finally {
    rmSync(marcas, { force: true })
    H.olvidarHechas()
  }
})
