import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { alcanceDe, avanceMias, cambiosDe, comprobable, cuentas, estadoVisto, pedidoDe, pierdePrueba, queFallan, type ReglaConResultado } from './mis-reglas'
import type { FormaPrueba, MisReglas } from './mis-reglas-tipos'

const TEXTO: FormaPrueba = { forma: 'texto', busca: 'barato', debe: 'no_aparecer' }
const PANTALLA: FormaPrueba = { forma: 'pantalla', ruta: '/', sesion: 'sin', seVe: '$' }
const prueba = (que: FormaPrueba, aprobada = true) => ({ que, aprobada, enPalabras: 'Busca eso', huella: 'h1' })
const AYER = '2026-12-21T10:00:00Z'
const regla = (x: Partial<ReglaConResultado> = {}): ReglaConResultado => ({ id: 'r', texto: 'No decir barato', modo: 'comprueba', alcance: { app: 'a1' }, activa: true, creada: AYER, prueba: prueba(TEXTO), resultado: { estado: 'cumple', detalle: '', cuando: AYER }, ...x })
const todo = (reglas: ReglaConResultado[]): MisReglas => ({ app: 'a1', tipo: 'tienda', reglas, resumen: { cumple: 0, falla: 0, persona: 0, apagadas: 0 }, comprobando: false })
const falla = (cuando: string | null = AYER, vieja = false) => ({ estado: 'falla' as const, detalle: 'Aparece en src/inicio.tsx:12', cuando, vieja })

describe('cómo se ve cada regla', () => {
  it('«cumple» solo con una prueba aprobada, corrida y al día, aunque el motor diga otra cosa', () => {
    expect(estadoVisto(regla(), false)).toBe('cumple')
    expect(estadoVisto(regla({ activa: false }), false)).toBe('apagada')
    expect(estadoVisto(regla({ modo: 'ia' }), false)).toBe('ia')
    expect(estadoVisto(regla({ prueba: undefined }), false)).toBe('sinPrueba')
    expect(estadoVisto(regla({ prueba: prueba(TEXTO, false) }), false)).toBe('porAprobar')
    expect(estadoVisto(regla({ resultado: { estado: 'cumple', detalle: '', cuando: null } }), false)).toBe('sinComprobar')
    expect(estadoVisto(regla({ resultado: { estado: 'cumple', detalle: '', cuando: AYER, vieja: true } }), false)).toBe('vieja')
    expect(estadoVisto(regla({ resultado: { estado: 'persona', detalle: 'No abrió', cuando: AYER } }), false)).toBe('persona')
    expect(estadoVisto(regla({ resultado: falla() }), false)).toBe('falla')
  })
  it('en una carpeta tuya solo se comprueban las de texto', () => {
    expect(comprobable(regla(), true)).toBe(true)
    expect(estadoVisto(regla(), true)).toBe('cumple')
    expect(comprobable(regla({ prueba: prueba(PANTALLA) }), true)).toBe(false)
    expect(estadoVisto(regla({ prueba: prueba(PANTALLA) }), true)).toBe('noEnCarpeta')
    expect(estadoVisto(regla({ prueba: prueba(PANTALLA) }), false)).toBe('cumple')
  })
  it('«comprobando» no tapa a las que no se pueden comprobar', () => {
    expect(estadoVisto(regla(), false, true)).toBe('comprobando')
    expect(estadoVisto(regla({ modo: 'ia' }), false, true)).toBe('ia')
    expect(estadoVisto(regla({ prueba: undefined }), false, true)).toBe('sinPrueba')
  })
})

describe('los números', () => {
  const reglas = [regla(), regla({ resultado: falla() }), regla({ resultado: falla(AYER, true) }), regla({ prueba: undefined }), regla({ prueba: prueba(TEXTO, false) }), regla({ modo: 'ia' }), regla({ activa: false }), regla({ prueba: prueba(PANTALLA) })]
  it('cada regla cuenta una sola vez', () => {
    const c = cuentas(reglas, false)
    expect(c).toEqual({ total: 8, cumplen: 2, fallan: 1, persona: 1, ia: 1, pendientes: 2, apagadas: 1 })
    expect(c.cumplen + c.fallan + c.persona + c.ia + c.pendientes + c.apagadas).toBe(c.total)
    expect(cuentas(reglas, true)).toMatchObject({ cumplen: 1, persona: 2 })
  })
  it('el avance del árbol: de las que hay que comprobar, las que cumplen hoy', () => {
    expect(avanceMias(todo(reglas), false)).toEqual({ cumple: 2, total: 6 })
    expect(avanceMias(todo([regla({ modo: 'ia' })]), false)).toBeNull()
    expect(avanceMias(null, false)).toBeNull()
  })
  it('fallan las comprobadas, también si el resultado es viejo; nunca una sin aprobar o apagada', () => {
    const ids = (d: boolean, ...xs: ReglaConResultado[]) => queFallan(todo(xs), d).map((r) => r.id)
    const f = falla()
    expect(ids(false, regla({ id: 'a', resultado: f }), regla({ id: 'b', resultado: falla(AYER, true) }), regla({ id: 'c', resultado: f, activa: false }), regla({ id: 'd', resultado: f, prueba: prueba(TEXTO, false) }), regla({ id: 'e', resultado: falla(null) }), regla({ id: 'f' }))).toEqual(['a', 'b'])
    expect(ids(true, regla({ id: 'p', prueba: prueba(PANTALLA), resultado: f }))).toEqual([])
  })
})

describe('escribir y editar', () => {
  it('manda solo lo que cambió', () => {
    const r = regla()
    expect(alcanceDe(r)).toBe('app')
    expect(alcanceDe(regla({ alcance: { tipo: 'tienda' } }))).toBe('tipo')
    expect(cambiosDe(r, { texto: ' No decir barato ', modo: 'comprueba', alcance: 'app' })).toBeNull()
    expect(cambiosDe(r, { texto: 'Otra', modo: 'ia', alcance: 'siempre' })).toEqual({ texto: 'Otra', modo: 'ia', alcance: 'siempre' })
  })
  it('avisa que la prueba se pierde solo si cambia el texto y había una', () => {
    expect(pierdePrueba(regla(), { texto: 'Otra' })).toBe(true)
    expect(pierdePrueba(regla(), { texto: 'No decir barato ' })).toBe(false)
    expect(pierdePrueba(regla({ prueba: undefined }), { texto: 'Otra' })).toBe(false)
  })
  it('el pedido a la IA dice la regla y lo que pasó', () => {
    expect(pedidoDe(regla({ resultado: falla() }))).toBe('Arregla esto en mi app: no cumple una regla mía, «No decir barato». Aparece en src/inicio.tsx:12. Que no cambie nada más.')
    expect(pedidoDe(regla({ texto: 'Nunca «barato»', resultado: falla() }))).toContain('mía, «Nunca “barato”».')
    expect(pedidoDe(regla({ resultado: { ...falla(), detalle: '' } }))).toBe('Arregla esto en mi app: no cumple una regla mía, «No decir barato». Que no cambie nada más.')
  })
})

it('los tipos son los mismos que los del motor', () => {
  const leer = (x: string) => readFileSync(new URL(x, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()
  expect(leer('./mis-reglas-tipos.ts')).toBe(leer('../../../../../../packages/puzel/src/mis-reglas/tipos.ts'))
})
