import { describe, expect, it } from 'vitest'
import { infer, tidy, type Box, type LNode } from '../src/index'

const b = (id: string, x: number, y: number, w: number, h: number, container = false): Box => ({ id, x, y, w, h, container })
const shape = (n: LNode | null): unknown => {
  if (!n) return null
  if (n.kind === 'leaf') return n.id
  if (n.kind === 'layer') return { layer: n.id, align: n.align, h: n.hAlign, pad: n.padding, content: shape(n.content) }
  return { [n.dir]: n.children.map(shape), gap: n.gap, align: n.align }
}

describe('infer', () => {
  it('apilados → columna con su separación y alineación', () => {
    const t = infer([b('titulo', 100, 40, 400, 60), b('texto', 100, 124, 400, 40), b('boton', 100, 190, 160, 44)])
    expect(shape(t)).toEqual({ column: ['titulo', 'texto', 'boton'], gap: 25, align: 'start' })
  })
  it('centrados → alineación al centro', () => {
    const t = infer([b('a', 200, 0, 400, 50), b('c', 350, 80, 100, 40)])
    expect(t && t.kind === 'group' && t.align).toBe('center')
  })
  it('lado a lado → fila (y el orden visual se respeta)', () => {
    const t = infer([b('c', 560, 0, 200, 300), b('a', 0, 10, 240, 280), b('b', 280, 0, 240, 300)])
    // a está corrida 10 px pero centrada en alto con las otras: centros iguales → alineadas al centro
    expect(shape(t)).toEqual({ row: ['a', 'b', 'c'], gap: 40, align: 'center' })
  })
  it('grilla 2×2 → columna de filas', () => {
    const t = infer([b('1', 0, 0, 100, 100), b('2', 120, 0, 100, 100), b('3', 0, 120, 100, 100), b('4', 120, 120, 100, 100)])
    expect(shape(t)).toEqual({ column: [{ row: ['1', '2'], gap: 20, align: 'start' }, { row: ['3', '4'], gap: 20, align: 'start' }], gap: 20, align: 'start' })
  })
  it('texto sobre una imagen → capa con el texto encima, centrado como estaba', () => {
    const t = infer([b('foto', 0, 0, 800, 400, true), b('titulo', 200, 150, 400, 60), b('sub', 250, 220, 300, 30)])
    expect(shape(t)).toEqual({ layer: 'foto', align: 'center', h: 'center', pad: 24, content: { column: ['titulo', 'sub'], gap: 10, align: 'center' } })
  })
  it('hero + tarjetas: columna con una capa y una fila', () => {
    const t = infer([b('hero', 0, 0, 1000, 300, true), b('h1', 40, 40, 500, 60), b('c1', 0, 340, 300, 200), b('c2', 350, 340, 300, 200), b('c3', 700, 340, 300, 200)])
    const s = shape(t) as { column: unknown[] }
    expect(s.column).toHaveLength(2)
    expect((s.column[0] as { layer: string }).layer).toBe('hero')
    expect((s.column[1] as { row: string[] }).row).toEqual(['c1', 'c2', 'c3'])
  })
  it('una forma que no puede ser fondo no captura elementos', () => {
    const t = infer([b('texto', 0, 0, 800, 400), b('dentro', 100, 100, 100, 40)])
    expect(t!.kind).toBe('group')
  })
  it('superpuestos sin contención → columna de arriba a abajo', () => {
    const t = infer([b('a', 0, 0, 200, 100), b('b', 100, 50, 200, 100)])
    expect(shape(t)).toMatchObject({ column: ['a', 'b'] })
  })
  it('alineaciones mezcladas → la de cada hijo', () => {
    const t = infer([b('titulo', 0, 0, 300, 40), b('foto', 250, 80, 500, 300), b('boton', 850, 420, 150, 40)])
    expect(t && t.kind === 'group' && t.selfAlign).toEqual(['start', 'center', 'end'])
  })
  it('vacío → null', () => {
    expect(infer([])).toBeNull()
  })
})

describe('tidy', () => {
  it('empareja la separación y alinea bordes casi iguales', () => {
    const moved = tidy([b('a', 100, 40, 400, 60), b('b', 103, 118, 400, 40), b('c', 98, 190, 400, 44)])
    // separaciones 18 y 32 → mediana 25 → 24 (múltiplo de 4); alineados al borde izquierdo del grupo
    expect(moved.get('b')).toEqual({ x: 98, y: 124 })
    expect(moved.get('c')).toEqual({ x: 98, y: 188 })
  })
  it('deja quieto lo que ya está ordenado', () => {
    expect(tidy([b('a', 0, 0, 100, 40), b('b', 0, 64, 100, 40)]).size).toBe(0)
  })
  it('mueve el contenido de una capa con ella (centrado)', () => {
    const moved = tidy([b('foto', 0, 0, 800, 400, true), b('t', 190, 170, 400, 60)])
    expect(moved.get('t')).toEqual({ x: 200, y: 170 })
  })
})
