import { describe, expect, it } from 'vitest'
import { agrupar, filtrar, mover, porLetras, primeraHabilitada } from './selector-logica'

const o = (texto: string, extra: { grupo?: string; deshabilitada?: boolean } = {}) => ({ valor: texto.toLowerCase(), texto, ...extra })
const ops = [o('Manzana'), o('Melón', { deshabilitada: true }), o('Mora'), o('Pera'), o('Piña', { deshabilitada: true })]

describe('selector: teclado', () => {
  it('las flechas saltan las opciones apagadas', () => {
    expect(mover(ops, 0, 1)).toBe(2)
    expect(mover(ops, 2, -1)).toBe(0)
    expect(mover(ops, 3, 1)).toBe(3) // la última habilitada: se queda
    expect(mover(ops, 0, -1)).toBe(0)
  })
  it('RePág/AvPág avanzan varias sin pasarse', () => {
    expect(mover(ops, 0, 8)).toBe(3)
    expect(mover(ops, 3, -8)).toBe(0)
  })
  it('sin nada elegido, la flecha va a la primera', () => {
    expect(mover(ops, -1, 1)).toBe(0)
  })
  it('Inicio y Fin van a la primera y la última habilitadas', () => {
    expect(primeraHabilitada(ops, 'inicio')).toBe(0)
    expect(primeraHabilitada(ops, 'fin')).toBe(3)
    expect(primeraHabilitada([o('x', { deshabilitada: true })], 'inicio')).toBe(-1)
  })
  it('una letra salta a la siguiente que empieza así y da la vuelta', () => {
    expect(porLetras(ops, 0, 'm')).toBe(2) // Melón está apagada
    expect(porLetras(ops, 2, 'm')).toBe(0)
    expect(porLetras(ops, 0, 'p')).toBe(3)
    expect(porLetras(ops, 0, 'z')).toBe(-1)
  })
  it('varias letras seguidas buscan el nombre completo, sin tildes', () => {
    expect(porLetras(ops, 0, 'mo')).toBe(2)
    expect(porLetras(ops, 0, 'ma')).toBe(0)
    expect(porLetras([o('Árbol'), o('Ave')], 1, 'ar')).toBe(0)
  })
})

describe('selector: búsqueda', () => {
  const tipos = [o('Tienda', { grupo: 'Vender' }), o('Clientes y ventas', { grupo: 'Vender' }), o('Cursos', { grupo: 'Enseñar' }), o('Diseño', { grupo: 'Crear' })]
  it('sin texto devuelve todas', () => {
    expect(filtrar(tipos, '  ')).toHaveLength(4)
  })
  it('no importan mayúsculas ni tildes, y busca también en el grupo', () => {
    expect(filtrar(tipos, 'DISENO').map((x) => x.texto)).toEqual(['Diseño'])
    expect(filtrar(tipos, 'ensenar').map((x) => x.texto)).toEqual(['Cursos'])
  })
  it('cada palabra tiene que estar', () => {
    expect(filtrar(tipos, 'clientes ventas').map((x) => x.texto)).toEqual(['Clientes y ventas'])
    expect(filtrar(tipos, 'clientes cursos')).toEqual([])
  })
  it('agrupa en el orden en que aparece cada grupo', () => {
    const { grupos, planas } = agrupar([tipos[0]!, tipos[2]!, tipos[1]!])
    expect(grupos.map((g) => g.titulo)).toEqual(['Vender', 'Enseñar'])
    expect(planas.map((x) => x.texto)).toEqual(['Tienda', 'Clientes y ventas', 'Cursos'])
  })
})
