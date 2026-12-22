import { describe, expect, it } from 'vitest'
import * as Q from './quick-diff'

const L = Q.renglones
const cambios = (a: string, b: string) => Q.diferenciasPorRenglon(L(a), L(b)).map(Q.aCambio)
const marcas = (a: string, b: string, indice: string | null = null) => Q.marcasDe(Q.armarModelo(b, { arbol: a, indice }))

describe('diferencias por renglón (DefaultLinesDiffComputer de VS Code)', () => {
  it('nada cambia: sin cambios', () => {
    expect(cambios('a\nb\nc\n', 'a\nb\nc\n')).toEqual([])
    expect(cambios('', '')).toEqual([])
  })
  it('agregado, modificado y borrado al estilo IChange', () => {
    expect(cambios('a\nb\nc\n', 'a\nnuevo\nb\nc\n')).toEqual([{ oInicio: 1, oFin: 0, mInicio: 2, mFin: 2 }])
    expect(cambios('a\nb\nc\n', 'a\nB\nc\n')).toEqual([{ oInicio: 2, oFin: 2, mInicio: 2, mFin: 2 }])
    // borrado: mInicio = renglón después del cual se borró, mFin = 0
    expect(cambios('a\nb\nc\n', 'a\nc\n')).toEqual([{ oInicio: 2, oFin: 2, mInicio: 1, mFin: 0 }])
    // borrado al principio: mInicio = 0
    expect(cambios('a\nb\nc\n', 'b\nc\n')).toEqual([{ oInicio: 1, oFin: 1, mInicio: 0, mFin: 0 }])
  })
  it('un archivo vacío que se llena cuenta como modificado (caso especial de VS Code)', () => {
    expect(cambios('', 'x\ny')).toEqual([{ oInicio: 1, oFin: 1, mInicio: 1, mFin: 2 }])
  })
  it('un renglón que solo cambia en espacios también es un cambio', () => {
    expect(cambios('a\n  b\nc', 'a\n    b\nc')).toEqual([{ oInicio: 2, oFin: 2, mInicio: 2, mFin: 2 }])
  })
  it('lo agregado se corre a donde corta mejor (shiftSequenceDiffs: menos sangría)', () => {
    const antes = 'function a() {\n  return 1\n}\n'
    const despues = 'function a() {\n  return 1\n}\n\nfunction b() {\n  return 1\n}\n'
    // el bloque nuevo es «\nfunction b() {…}», no «  return 1\n}\n\nfunction b() {»
    expect(cambios(antes, despues)).toEqual([{ oInicio: 3, oFin: 0, mInicio: 4, mFin: 7 }])
  })
  it('dos cambios separados por casi nada se juntan (removeVeryShortMatchingLinesBetweenDiffs)', () => {
    const a = 'uno\ndos\ntres\ncuatro\n}\ncinco\nseis\nsiete\n'
    const b = 'UNO\nDOS\nTRES\nCUATRO\n}\nCINCO\nseis\nsiete\n'
    expect(cambios(a, b)).toEqual([{ oInicio: 1, oFin: 6, mInicio: 1, mFin: 6 }])
  })
  it('CRLF del original se compara igual que LF', () => {
    expect(cambios('a\r\nb\r\n', 'a\nb\n')).toEqual([])
  })
  it('archivos grandes usan Myers y dan lo mismo', () => {
    const base = Array.from({ length: 2000 }, (_, i) => `renglón ${i}`)
    const nuevo = [...base]
    nuevo.splice(1500, 1, 'cambiado')
    nuevo.splice(10, 0, 'agregado')
    expect(Q.diferenciasPorRenglon(base, nuevo).map(Q.aCambio)).toEqual([
      { oInicio: 10, oFin: 0, mInicio: 11, mFin: 11 },
      { oInicio: 1501, oFin: 1501, mInicio: 1502, mFin: 1502 },
    ])
  })
})

describe('utilidades de quickDiff.ts', () => {
  const ag = { oInicio: 3, oFin: 0, mInicio: 4, mFin: 6 }
  const bo = { oInicio: 2, oFin: 3, mInicio: 1, mFin: 0 }
  const mo = { oInicio: 5, oFin: 6, mInicio: 5, mFin: 5 }
  it('tipo, alto, fin y si toca un renglón', () => {
    expect([Q.tipoDe(ag), Q.tipoDe(bo), Q.tipoDe(mo)]).toEqual(['agregado', 'borrado', 'modificado'])
    expect([Q.altoDe(ag), Q.altoDe(bo), Q.altoDe(mo)]).toEqual([3, 2, 3])
    expect([Q.finModificado(ag), Q.finModificado(bo), Q.finModificado({ oInicio: 1, oFin: 1, mInicio: 0, mFin: 0 })]).toEqual([6, 1, 1])
    expect(Q.tocaRenglon(5, ag)).toBe(true)
    expect(Q.tocaRenglon(1, bo)).toBe(true)
    expect(Q.tocaRenglon(2, bo)).toBe(false)
    expect(Q.tocaRenglon(1, { oInicio: 1, oFin: 1, mInicio: 0, mFin: 0 })).toBe(true)
    expect(Q.rot(-1, 3)).toBe(2)
  })
})

describe('marcas del margen (QuickDiffDecorator)', () => {
  it('barra en cada renglón agregado o cambiado, triangulito en el renglón antes de lo borrado', () => {
    expect(marcas('a\nb\nc\n', 'a\nnuevo\nb\nc\n')).toEqual([{ tipo: 'agregado', secundaria: false, desde: 2, hasta: 2 }])
    expect(marcas('a\nb\nc\nd\n', 'a\nB\nC\nd\n')).toEqual([{ tipo: 'modificado', secundaria: false, desde: 2, hasta: 3 }])
    expect(marcas('a\nb\nc\n', 'a\nc\n')).toEqual([{ tipo: 'borrado', secundaria: false, desde: 1, hasta: 1 }])
    expect(marcas('a\nb\nc\n', 'b\nc\n')).toEqual([{ tipo: 'borrado', secundaria: false, desde: 1, hasta: 1, arriba: true }])
  })
  it('sin bases (archivo sin seguir) no hay marcas', () => {
    expect(Q.marcasDe(Q.armarModelo('x', null))).toEqual([])
  })
  it('lo almacenado se ve tenue (secundaria) y no se repite donde ya hay un cambio sin almacenar', () => {
    const head = 'a\nb\nc\nd\ne\n'
    const indice = 'a\nB\nc\nd\ne\n' // b → B ya almacenado
    const ahora = 'a\nB\nc\nd\nE\n' // y e → E sin almacenar
    const m = Q.armarModelo(ahora, { arbol: indice, indice: head })
    expect(m.fuentes).toEqual(['arbol', 'indice'])
    expect(Q.marcasDe(m)).toEqual([
      { tipo: 'modificado', secundaria: true, desde: 2, hasta: 2 },
      { tipo: 'modificado', secundaria: false, desde: 5, hasta: 5 },
    ])
    // e → E es el mismo cambio en las dos fuentes (mismo texto original): queda una sola vez
    expect(m.cambios.map((c) => c.fuente)).toEqual(['indice', 'arbol'])
    expect(m.porFuente.get('arbol')).toEqual([1])
  })
  it('un agregado almacenado al que se le sumaron renglones: lo tenue es solo lo que no es nuevo', () => {
    const head = 'a\nz\n'
    const indice = 'a\nx\nz\n'
    const ahora = 'a\nx\ny\nz\n'
    expect(Q.marcasDe(Q.armarModelo(ahora, { arbol: indice, indice: head }))).toEqual([
      { tipo: 'agregado', secundaria: true, desde: 2, hasta: 2 },
      { tipo: 'agregado', secundaria: false, desde: 3, hasta: 3 },
    ])
  })
})

describe('navegar (findNextClosestChange / findPreviousClosestChange)', () => {
  const m = Q.armarModelo('A\nb\nc\nD\ne\nf\nG\n', { arbol: 'a\nb\nc\nd\ne\nf\ng\n', indice: null })
  it('el siguiente y el anterior, con vuelta', () => {
    expect(m.cambios.map((c) => c.cambio.mInicio)).toEqual([1, 4, 7])
    expect(Q.siguienteCercano(m, 2)).toBe(1)
    expect(Q.siguienteCercano(m, 4)).toBe(1)
    expect(Q.siguienteCercano(m, 4, false)).toBe(2)
    expect(Q.siguienteCercano(m, 8)).toBe(0)
    expect(Q.anteriorCercano(m, 5)).toBe(1)
    expect(Q.anteriorCercano(m, 4, false)).toBe(0)
    expect(Q.anteriorCercano(m, 0)).toBe(2)
  })
  it('selector de fuente cuando un cambio está en las dos', () => {
    const d = Q.armarModelo('a\nB2\nc\n', { arbol: 'a\nB\nc\n', indice: 'a\nb\nc\n' })
    expect(d.cambios.length).toBe(2)
    expect(Q.fuentesConCambio(d, 0)).toEqual(['arbol', 'indice'])
    const i = d.cambios.findIndex((c) => c.fuente === 'arbol')
    expect(d.cambios[Q.cambiarFuente(d, i, 'indice')]!.fuente).toBe('indice')
  })
})

describe('revertir y almacenar un cambio', () => {
  const aplicar = (s: string, e: { desde: number; hasta: number; texto: string }) => s.slice(0, e.desde) + e.texto + s.slice(e.hasta)
  const casos: [string, string, string][] = [
    ['modificado', 'a\nb\nc\n', 'a\nB\nc\n'],
    ['agregado en medio', 'a\nc\n', 'a\nb\nc\n'],
    ['agregado al final sin salto', 'a\nb', 'a\nb\nc'],
    ['agregado al final con salto', 'a\n', 'a\nb\n'],
    ['agregado al principio', 'b\n', 'a\nb\n'],
    ['borrado en medio', 'a\nb\nc\n', 'a\nc\n'],
    ['borrado al principio', 'a\nb\n', 'b\n'],
    ['borrado al final', 'a\nb', 'a'],
    ['todo nuevo', '', 'x\ny\n'],
  ]
  for (const [nombre, original, ahora] of casos)
    it(`revertir: ${nombre}`, () => {
      const ms = Q.diferenciasPorRenglon(L(original), L(ahora))
      expect(ms.length).toBe(1)
      expect(aplicar(ahora, Q.edicionParaRevertir(ahora, original, ms[0]!))).toBe(original)
    })
  it('revertir uno de dos deja el otro (como applyLineChanges con los demás)', () => {
    const original = 'a\nb\nc\nd\ne\nf\n'
    const ahora = 'A\nb\nc\nd\ne\nF\n'
    const ms = Q.diferenciasPorRenglon(L(original), L(ahora))
    expect(ms.length).toBe(2)
    expect(aplicar(ahora, Q.edicionParaRevertir(ahora, original, ms[0]!))).toBe(Q.aplicarCambios(original, ahora, [ms[1]!]))
    expect(Q.aplicarCambios(original, ahora, [ms[1]!])).toBe('a\nb\nc\nd\ne\nF\n')
  })
  it('almacenar: el bloque que va al motor, y lo que quedaría en el índice', () => {
    const ms = Q.diferenciasPorRenglon(L('a\nc\n'), L('a\nb\nc\n'))
    expect(Q.aBloque(ms[0]!)).toEqual({ antesDesde: 2, antesHasta: 2, despuesDesde: 2, despuesHasta: 3 })
    expect(Q.aplicarCambios('a\nc\n', 'a\nb\nc\n', ms)).toBe('a\nb\nc\n')
  })
})
