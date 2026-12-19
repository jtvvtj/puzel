import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { correrSonda, correrSondas } from '../src/comprobar/arnes'
import { PROPIAS, SONDAS } from '../src/comprobar/indice'
import { aplicables, formatComprobacion, listaReglas, pideServidor, rasgosDe, reglas, tipoDe } from '../src/reglas'
import { AZAR_PREDECIBLE } from '../src/comprobar/owasp'
import { GENERALES } from '../src/comprobar/generales'
import { FALLAS_GENERALES } from './apps/fallas-generales'
import { FALLAS_PAGINAS } from './apps/fallas-paginas'
import { FALLAS, armar, probarFallas } from './apps/probar'

beforeAll(() => void (process.env.PUZEL_SIN_ENCIERRO = '1'))
afterAll(() => void delete process.env.PUZEL_SIN_ENCIERRO)

describe('reglas de calidad', () => {
  it('son 273, numeradas y con un ejemplo real cada una', () => {
    expect(reglas().map((r) => r.n)).toEqual(Array.from({ length: 273 }, (_, i) => i + 1))
    expect(reglas().every((r) => r.ejemplos.length && r.ejemplos.every((e) => /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\//.test(e.url)))).toBe(true)
  })
  it('elige según el pedido', () => {
    const t = rasgosDe('Tienda con carrito, cuentas, pagos y base de datos. GET /api/salud responde 200.')
    expect(tipoDe('Tienda con carrito')).toBe('tienda')
    expect(tipoDe('Asistente con IA para una tienda')).toBe('ia')
    expect(t.has('salud')).toBe(false)
    expect(aplicables(t).some((r) => r.grupo === 'pagos')).toBe(true)
    expect(aplicables(rasgosDe('una landing con precios')).some((r) => r.grupo === 'pagos' || r.grupo === 'datos')).toBe(false)
    expect(pideServidor('Tienda con servidor y base de datos')).toBe(true)
    expect(pideServidor('No hace falta backend: usa datos de ejemplo')).toBe(false)
  })
  it('Math.random() en un secreto se detecta; en la clave que evita repetir un envío, no', () => {
    for (const n of ['token', 'tokenCliente', 'codigoCliente', 'secretoCliente', 'claveClienteNueva', 'sesion']) expect(AZAR_PREDECIBLE.test(`const ${n} = Math.random()`), n).toBe(true)
    for (const n of ['claveCliente', 'clave_cliente', 'llaveIdempotencia', 'claveDeIdempotencia']) expect(AZAR_PREDECIBLE.test(`const ${n} = Math.random()`), n).toBe(false)
  })
  it('la lista separa lo que ya trae la base', async () => {
    const con = await listaReglas('tienda con servidor, cuentas y pagos', true)
    expect(con).toMatch(/Otras \d+ ya vienen resueltas en la base/)
    expect(con).toMatch(/^37\. /m)
  })
  it('devuelve las fallas de a 4, primero lo que se rompió, y junta la causa común', () => {
    const r = (regla: number, estado: 'falta' | 'no_comprobada' | 'cumple', detalle = `d${regla}`) => ({ regla, estado, detalle, ms: 1 })
    const t = formatComprobacion({ tipo: 'tienda', rasgos: [], resultados: [36, 37, 38, 39, 40, 41].map((n) => r(n, 'falta')) }, { 41: { estado: 'cumple', cumplio: true, detalle: '', version: '' } })
    expect(t.match(/^✖/gm)).toHaveLength(4)
    expect(t.indexOf('✖ 41')).toBeLessThan(t.indexOf('✖ 36'))
    expect(t).toContain('Quedan 2 más')
    const c = formatComprobacion({ tipo: 'tienda', rasgos: [], resultados: [36, 37, 38].map((n) => r(n, 'no_comprobada', 'no arranca')) })
    expect(c.match(/no arranca/g)).toHaveLength(1)
    const v = formatComprobacion({ tipo: 'tienda', rasgos: [], resultados: [r(36, 'falta'), r(37, 'falta')] }, { 36: { estado: 'falta', cumplio: false, detalle: 'd36', version: '', veces: 3 }, 37: { estado: 'falta', cumplio: false, detalle: 'otra cosa', version: '', veces: 3 } })
    expect(v).toMatch(/✖ 37/)
    expect(v).not.toMatch(/✖ 36/)
    expect(v).toContain('No sigas intentando')
  })
})

describe('comprobaciones generales', () => {
  // con páginas compiladas y las 73 fallas: tsx test/apps/completa.ts <proyecto> [--fallas] (unos 2 minutos)
  it('cada una tiene su falla a propósito', () => expect(Object.keys(FALLAS_GENERALES).sort()).toEqual(Object.keys(GENERALES).sort()))
  it('las que no necesitan páginas compiladas pasan en la base', async () => {
    const conProyecto = [20, 24, 33, 84, 86, 88, 91, 92, 94, 96, 102, 110, 111, 113, 115, 116, 117, 119, 120, 26, 73, 87, 112, 114]
    const rs = await correrSondas(Object.entries(GENERALES).filter(([n]) => !conProyecto.includes(Number(n))).map(([n, s]) => [Number(n), s]), armar('tienda'), { aLaVez: 5 })
    expect(rs.filter((r) => r.estado !== 'cumple')).toEqual([])
  }, 240_000)
})

it('la regla 46 también detecta la devolución de un pedido que nadie pagó', async () => {
  const dir = armar('tienda', [['rutas.ts', "if (!['pagado', 'despachado'].includes(p.estado)) throw conflicto('no_pagado', 'Solo se devuelven pedidos pagados.')", '']])
  expect(await correrSonda(46, SONDAS.tienda![46]!, dir)).toMatchObject({ estado: 'falta', detalle: 'devuelve dinero de un pedido que nadie pagó' })
}, 60_000)

describe.each(Object.keys(FALLAS))('comprobaciones de %s', (tipo) => {
  it('la app de referencia cumple todas', async () => {
    const rs = await correrSondas(Object.entries(SONDAS[tipo]!).filter(([n]) => FALLAS[tipo]![Number(n)]).map(([n, s]) => [Number(n), s]), armar(tipo))
    expect(rs.filter((r) => r.estado !== 'cumple')).toEqual([])
  }, 240_000)
  it('cada regla tiene su falla a propósito y la detecta', async () => {
    const propias = Object.keys(PROPIAS[tipo]!)
    expect(propias.filter((n) => !FALLAS[tipo]![Number(n)] && !FALLAS_PAGINAS[tipo]?.[Number(n)])).toEqual([])
    expect(await probarFallas(tipo)).toEqual([])
  }, 400_000)
})
