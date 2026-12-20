import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { circulos, grafo, importsJs, importsPy, problemasDeCirculos, resolverJs, resolverPy } from '../src/limpio/ciclos'
import { archivosDe, motivoParaSaltar } from '../src/limpio/cuales'
import type { Herramientas } from '../src/limpio/herramientas'
import { arreglarLimpio, leerModo, otraIA, pedidoLimpieza, pruebasPerdidas, resumir, revisarLimpio, type PiezasArreglo } from '../src/limpio/index'
import { archivosGrandes, leerCopias, leerCsv, leerEslint, leerLizard, leerRuff, leerSinUsar, rutaDe, sinRepetir } from '../src/limpio/medir'
import { reglasLimpias, validarReglas } from '../src/limpio/reglas'
import type { Problema, ResultadoLimpio } from '../src/limpio/tipos'

const carpetas: string[] = []
const nueva = (archivos: Record<string, string>) => {
  const d = mkdtempSync(join(tmpdir(), 'limpio-'))
  carpetas.push(d)
  for (const [k, v] of Object.entries(archivos)) {
    mkdirSync(dirname(join(d, k)), { recursive: true })
    writeFileSync(join(d, k), v)
  }
  return d
}
afterEach(() => {
  for (const d of carpetas.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('la guía', () => {
  it('cada regla tiene fuente con enlace, y hay de las tres capas', () => {
    const r = reglasLimpias()
    expect(r.length).toBeGreaterThan(20)
    expect(new Set(r.map((x) => x.capa))).toEqual(new Set(['principio', 'medida', 'lenguaje']))
    for (const x of r) expect(x.fuentes[0]!.url).toMatch(/^https:\/\//)
  })
  it('rechaza una regla sin fuente o repetida', () => {
    const base = { id: 'a', capa: 'medida', tema: 't', regla: 'r', explicacion: 'e', paraLaIA: 'p', fuentes: [{ nombre: 'n', url: 'https://x' }] }
    expect(() => validarReglas({ reglas: [{ ...base, fuentes: [] }] })).toThrow(/fuente/)
    expect(() => validarReglas({ reglas: [base, base] })).toThrow(/repetido/)
  })
})

describe('qué se revisa', () => {
  const ctx = { bibliotecas: new Set(['magicui', 'shadcn']), original: { 'src/app/page.tsx': 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' } }
  it('deja fuera piezas, lo de Puzel, paquetes, generados y bloqueos', () => {
    expect(motivoParaSaltar('src/components/magicui/marquee/marquee.tsx', ctx)).toBe('pieza')
    expect(motivoParaSaltar('src/components/home/Inicio.tsx', ctx)).toBeNull()
    expect(motivoParaSaltar('src/base/cuentas.tsx', ctx)).toBe('puzel')
    expect(motivoParaSaltar('src/puente/next-link.tsx', ctx)).toBe('puzel')
    expect(motivoParaSaltar('servidor/base/x.ts', ctx)).toBe('puzel')
    expect(motivoParaSaltar('servidor/rutas.ts', ctx)).toBeNull()
    expect(motivoParaSaltar('node_modules/a/index.js', ctx)).toBe('carpeta')
    expect(motivoParaSaltar('web/dist/a.js', ctx)).toBe('carpeta')
    expect(motivoParaSaltar('package-lock.json', ctx)).toBe('generado')
    expect(motivoParaSaltar('src/routeTree.gen.ts', ctx)).toBe('generado')
    expect(motivoParaSaltar('src/vite-env.d.ts', ctx)).toBe('generado')
    expect(motivoParaSaltar('app/migrations/0001_inicial.py', ctx)).toBe('generado')
    expect(motivoParaSaltar('src/x.ts', ctx, () => '// @generated por prisma\nexport {}')).toBe('generado')
    expect(motivoParaSaltar('README.md', ctx)).toBe('no-es-codigo')
  })
  it('deja fuera lo de la app original que nadie tocó, y revisa lo cambiado', () => {
    expect(motivoParaSaltar('src/app/page.tsx', ctx, () => '')).toBe('sin-cambios')
    expect(motivoParaSaltar('src/app/page.tsx', ctx, () => 'cambiado')).toBeNull()
  })
  it('recorre la app sin seguir enlaces', () => {
    const d = nueva({ 'src/a.ts': 'export const a = 1', 'src/components/shadcn/button/button.tsx': 'x', 'node_modules/p/i.js': 'x', 'public/vendor.js': 'x', 'notas.txt': 'x' })
    symlinkSync('/etc', join(d, 'src', 'afuera'))
    const r = archivosDe(d, { bibliotecas: new Set(['shadcn']) })
    expect(r.revisar).toEqual(['src/a.ts'])
    expect(r.todos).toEqual(['src/a.ts', 'src/components/shadcn/button/button.tsx'])
    expect(r.saltados).toEqual({ carpeta: 2, pieza: 1 })
  })
})

describe('lo que dicen las herramientas', () => {
  const rev = new Set(['src/a.tsx', 'src/b.ts', 'app/x.py'])
  it('rutas: relativas, sin salirse de la app', () => {
    expect(rutaDe('/app', '/app/src/a.ts')).toBe('src/a.ts')
    expect(rutaDe('/app', './src/a.ts')).toBe('src/a.ts')
    expect(rutaDe('/app', '/otra/a.ts')).toBeNull()
  })
  it('CSV con comillas y comas adentro', () => {
    expect(leerCsv('1,"a, b","c ""d"""\n2,x,y\n')).toEqual([['1', 'a, b', 'c "d"'], ['2', 'x', 'y']])
  })
  it('Lizard: largo (más margen en pantallas), caminos y datos de entrada', () => {
    const csv = ['90,3,10,1,95,"P@1-95@./src/a.tsx","./src/a.tsx","Pantalla","Pantalla ( p )",1,95', '70,20,10,7,70,"f@3-72@./src/b.ts","./src/b.ts","f","f ( a,b )",3,72', '200,40,1,9,200,"g@1@./src/fuera.ts","./src/fuera.ts","g","g",1,200'].join('\n')
    const h = leerLizard(csv, '/app', rev, { largo: 60, largoPantallas: 100, caminos: 15, datos: 5 })
    expect(h.map((x) => `${x.regla}:${x.archivo}:${x.linea}`)).toEqual(['funciones-cortas:src/b.ts:3', 'pocos-caminos:src/b.ts:3', 'pocos-datos-de-entrada:src/b.ts:3'])
    expect(h[0]!.explicacion).toContain('«f» tiene 70 renglones')
  })
  it('jscpd: el problema va en el archivo revisado', () => {
    const json = JSON.stringify({ duplicates: [{ lines: 12, firstFile: { name: '/app/src/base/ui.tsx', start: 1, end: 12 }, secondFile: { name: '/app/src/a.tsx', start: 20, end: 31, startLoc: { line: 20 }, endLoc: { line: 31 } } }] })
    expect(leerCopias(json, '/app', rev)).toEqual([{ regla: 'sin-copiar-pegar', archivo: 'src/a.tsx', linea: 20, explicacion: 'Estos 12 renglones (del 20 al 31) son iguales a los de src/base/ui.tsx (renglón 1).' }])
  })
  it('código sin usar: solo lo seguro y lo revisado', () => {
    const json = JSON.stringify({ findings: [{ category: 'unused-export', path: '/app/src/b.ts', name: 'f', confidence: 85, start: { line: 4 } }, { category: 'unused-import', path: '/app/src/b.ts', name: 'g', confidence: 70, start: { line: 1 } }, { category: 'unused-file', path: '/app/src/base/x.ts', confidence: 95 }] })
    expect(leerSinUsar(json, '/app', rev).map((x) => x.explicacion)).toEqual(['«f» se ofrece a otros archivos, pero ninguno lo usa.'])
  })
  it('ESLint y Ruff en palabras simples', () => {
    const es = JSON.stringify([{ filePath: '/app/src/b.ts', messages: [{ ruleId: 'eqeqeq', message: "Expected '===' and instead saw '=='.", line: 2 }, { ruleId: '@typescript-eslint/no-unused-vars', message: "'x' is assigned a value but never used.", line: 3 }, { ruleId: 'otra', message: '', line: 4 }] }])
    expect(leerEslint(es, '/app', rev).map((x) => `${x.regla}:${x.explicacion}`)).toEqual(['comparar-exacto:Aquí se compara con == o !=. Con === o !== la comparación es exacta.', 'sin-codigo-sin-usar:«x» se crea pero no se usa.'])
    const ru = JSON.stringify([{ code: 'B006', filename: '/app/app/x.py', message: 'Do not use mutable data structures', location: { row: 9 } }, { code: 'F401', filename: '/app/app/x.py', message: '`os` imported but unused', location: { row: 1 } }])
    expect(leerRuff(ru, '/app', rev).map((x) => `${x.regla}:${x.linea}`)).toEqual(['sin-valores-compartidos:9', 'sin-codigo-sin-usar:1'])
  })
  it('archivos grandes y sin repetidos', () => {
    expect(archivosGrandes([{ archivo: 'a.ts', texto: 'x\n\n'.repeat(501) }], 500)).toHaveLength(1)
    expect(archivosGrandes([{ archivo: 'a.ts', texto: 'x\n\n'.repeat(500) }], 500)).toHaveLength(0)
    const h = { regla: 'r', archivo: 'a', linea: 1, explicacion: 'x' }
    expect(sinRepetir([h, { ...h, explicacion: 'y' }, { ...h, linea: 0 }]).map((x) => x.linea)).toEqual([0, 1])
  })
})

describe('archivos en círculo', () => {
  it('lee los import que se cargan al arrancar', () => {
    expect(importsJs("import a from './a'\nimport type { T } from './t'\nimport { type U } from './u'\nexport * from \"./b\"\nimport './c.css'\nconst d = require('./d')\nfunction f() { import('./e') }")).toEqual(['./a', './b', './c.css', './d'])
    expect(importsPy('from . import precios\nfrom tienda.pedidos import resumen\nimport os, tienda.x\ndef f():\n    import tienda.y')).toEqual(['.', '.precios', 'tienda.pedidos', 'tienda.pedidos.resumen', 'os', 'tienda.x'])
  })
  it('resuelve rutas de la app', () => {
    const hay = new Set(['src/a.ts', 'src/lib/index.tsx', 'tienda/precios.py', 'tienda/__init__.py'])
    expect(resolverJs('src/b.ts', './a.js', hay)).toBe('src/a.ts')
    expect(resolverJs('src/b.ts', '@/lib', hay)).toBe('src/lib/index.tsx')
    expect(resolverJs('src/b.ts', 'react', hay)).toBeNull()
    expect(resolverPy('tienda/pedidos.py', '.precios', hay)).toBe('tienda/precios.py')
    expect(resolverPy('tienda/pedidos.py', 'tienda.precios', hay)).toBe('tienda/precios.py')
  })
  it('encuentra el círculo y lo cuenta una vez', () => {
    const t = new Map([['src/a.ts', "import { b } from './b'"], ['src/b.ts', "import { c } from './c'"], ['src/c.ts', "import { a } from './a'"], ['src/d.ts', "import { a } from './a'"]])
    expect(circulos(grafo(t))).toEqual([['src/a.ts', 'src/b.ts', 'src/c.ts']])
    expect(problemasDeCirculos(t, new Set(['src/b.ts']))).toEqual([{ regla: 'sin-circulos', archivo: 'src/b.ts', linea: 1, explicacion: 'Estos 3 archivos se necesitan en círculo: src/a.ts, src/b.ts, src/c.ts.' }])
    expect(problemasDeCirculos(t, new Set(['src/d.ts']))).toEqual([])
  })
})

describe('puntaje', () => {
  const reglas = reglasLimpias()
  it('cuenta solo las reglas medidas y del lenguaje de la app', () => {
    const r = resumir([{ regla: 'sin-copiar-pegar', archivo: 'a.ts', linea: 1, explicacion: 'x' }], reglas, new Set(['typescript']), new Set(['puzel', 'copias']), { lizard: 'Falta Python para medirla.' })
    const de = (id: string) => r.reglas.find((x) => x.id === id)
    expect(de('sin-valores-compartidos')).toBeUndefined()
    expect(de('funciones-cortas')).toMatchObject({ estado: 'sin-medir', nota: 'Falta Python para medirla.' })
    expect(de('sin-copiar-pegar')).toMatchObject({ estado: 'falta', problemas: 1 })
    expect(r.puntaje).toEqual({ cumple: 2, total: 3 })
    expect(r.problemas[0]!.enlace).toMatch(/^https:/)
  })
})

describe('revisarLimpio', () => {
  const sinHerramientas = (casa: string): Herramientas => ({ node: process.execPath, eslint: null, eslintConfig: null, jscpd: null, jscpdConfig: null, python: null, ruff: null, casa, avisos: ['Para medir el largo de las funciones necesito Python 3.'] })
  it('sin herramientas, igual mide lo propio y avisa', async () => {
    const d = nueva({ 'src/a.ts': "import { b } from './b'\n" + 'export const x = 1\n'.repeat(600), 'src/b.ts': "import { x } from './a'\nexport const b = x", 'src/base/ui.tsx': 'x' })
    const casa = nueva({})
    const r = await revisarLimpio(d, { herramientas: sinHerramientas(casa) })
    expect(r.revisados).toBe(2)
    expect(r.problemas.map((p) => p.regla).sort()).toEqual(['archivos-medianos', 'sin-circulos'])
    expect(r.puntaje).toEqual({ cumple: 0, total: 2 })
    expect(r.avisos[0]).toContain('Python')
  })
  it('no sigue enlaces dentro de la app', async () => {
    const d = nueva({ 'src/a.ts': 'x' })
    symlinkSync('/etc', join(d, 'afuera'))
    await expect(revisarLimpio(d, { herramientas: sinHerramientas(nueva({})) })).rejects.toThrow(/enlace/)
  })
  const cache = process.env.PUZEL_HERRAMIENTAS ?? join(homedir(), '.cache', 'puzel', 'herramientas')
  it.skipIf(!existsSync(join(cache, 'py', 'listo.json')) || !existsSync(join(cache, 'npm', 'listo.json')))('con las herramientas de verdad, en Python', async () => {
    const d = nueva({
      'tienda/__init__.py': '',
      'tienda/precios.py': 'import os\nfrom tienda import pedidos\n\ndef agregar(item, lista=[]):\n    lista.append(item)\n    return lista\n\ndef total(a, b, c, d, e, f, g):\n    try:\n        return a == None\n    except:\n        pass\n',
      'tienda/pedidos.py': 'from tienda.precios import agregar\n',
    })
    const r = await revisarLimpio(d)
    const reglas = new Set(r.problemas.map((p) => p.regla))
    for (const x of ['sin-codigo-sin-usar', 'sin-valores-compartidos', 'pocos-datos-de-entrada', 'comparar-exacto', 'no-esconder-errores', 'sin-circulos']) expect(reglas).toContain(x)
  }, 60_000)
})

describe('arreglar con otra IA', () => {
  const p = (regla: string, n = 1): Problema => ({ regla, archivo: 'src/a.ts', linea: n, explicacion: 'algo', enlace: 'https://x' })
  it('el pedido lista lo encontrado, lo que pide cada regla y las reglas de juego', () => {
    const t = pedidoLimpieza([p('funciones-cortas', 9), p('sin-codigo-sin-usar', 2)])
    expect(t.indexOf('Sin código que nadie usa')).toBeLessThan(t.indexOf('Funciones que se leen de una vez'))
    expect(t).toContain('- src/a.ts:2 — algo')
    expect(t).toContain('No toques src/components/<biblioteca>/')
    expect(t).toContain('eslint-disable')
    expect(t).toContain('por si acaso')
    expect(pedidoLimpieza(Array.from({ length: 50 }, (_, i) => p('pocos-caminos', i)), { tope: 10 })).toContain('Hay 40 puntos más')
  })
  it('elige otra IA: otro modelo y, si se puede, otro agente', () => {
    const ficha = { agente: 'opencode', modelo: 'opencode-go/a' }
    expect(otraIA(ficha, [{ agente: 'opencode', modelo: 'opencode-go/a' }, { agente: 'opencode', modelo: 'opencode-go/b' }, { agente: 'claude', modelo: 'sonnet' }])).toEqual({ agente: 'claude', modelo: 'sonnet' })
    expect(otraIA(ficha, [{ agente: 'opencode', modelo: 'opencode-go/b' }])).toEqual({ agente: 'opencode', modelo: 'opencode-go/b' })
    expect(otraIA(ficha, [{ agente: 'opencode', modelo: 'opencode-go/a' }])).toBeNull()
  })
  it('pruebas perdidas: solo las que pasaban y ya no', () => {
    expect(pruebasPerdidas([{ n: 1, estado: 'cumple' }, { n: 2, estado: 'falta' }, { n: 3, estado: 'cumple' }], [{ n: 1, estado: 'cumple' }, { n: 2, estado: 'falta' }, { n: 3, estado: 'falta' }])).toEqual([3])
  })
  it('modo guardado: lo desconocido queda en «avisar»', () => {
    expect(leerModo('arreglar')).toBe('arreglar')
    expect(leerModo(undefined)).toBe('avisar')
    expect(leerModo('borrar todo')).toBe('avisar')
  })
  const res = (n: number): ResultadoLimpio => ({ cuando: '', puntaje: { cumple: 5 - n, total: 5 }, reglas: [], problemas: Array.from({ length: n }, (_, i) => p('pocos-caminos', i)), revisados: 1, fuera: [], lenguajes: [], avisos: [], tiempos: {} })
  const piezas = (despues: { estado: string }[], limpio: number[]) => {
    const hechos: string[] = []
    let vuelta = 0
    let pruebas = 0
    const x: PiezasArreglo = {
      revisar: async () => res(limpio[vuelta++]!),
      probarReglas: async () => (pruebas++ ? despues : [{ estado: 'cumple' }, { estado: 'cumple' }]).map((e, n) => ({ n, estado: e.estado })),
      guardarVersion: (t) => (hechos.push(`guardar:${t}`), 'v1'),
      volverA: (v) => void hechos.push(`volver:${v}`),
      pedirA: async (ia) => void hechos.push(`pedir:${ia.modelo}`),
    }
    return { x, hechos }
  }
  const ias = [{ agente: 'claude', modelo: 'sonnet' }]
  it('si todo sigue pasando y queda mejor, se queda', async () => {
    const { x, hechos } = piezas([{ estado: 'cumple' }, { estado: 'cumple' }], [3, 1])
    const r = await arreglarLimpio({ agente: 'opencode', modelo: 'm' }, ias, x)
    expect(r.fin).toBe('arreglado')
    expect(hechos).toEqual(['guardar:Antes de ordenar el código', 'pedir:sonnet'])
  })
  it('si una prueba que pasaba deja de pasar, deshace', async () => {
    const { x, hechos } = piezas([{ estado: 'cumple' }, { estado: 'falta' }], [3, 1])
    const r = await arreglarLimpio({ modelo: 'm' }, ias, x)
    expect(r).toMatchObject({ fin: 'deshecho', perdidas: [1] })
    expect(hechos.at(-1)).toBe('volver:v1')
  })
  it('si queda peor, deshace; sin problemas o sin otra IA, no hace nada', async () => {
    expect((await arreglarLimpio({ modelo: 'm' }, ias, piezas([{ estado: 'cumple' }, { estado: 'cumple' }], [2, 4]).x)).fin).toBe('deshecho')
    const sin = piezas([], [0])
    expect((await arreglarLimpio({ modelo: 'm' }, ias, sin.x)).fin).toBe('nada')
    const misma = piezas([], [2])
    expect((await arreglarLimpio({ modelo: 'sonnet' }, ias, misma.x)).fin).toBe('sin-otra-ia')
    expect(misma.hechos).toEqual([])
  })
})
