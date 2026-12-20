import { expect, it } from 'vitest'
import { diferencias, resumir } from './diferencias'

const corto = (rs: { tipo: string; texto?: string; cuantos?: number }[]) => rs.map((r) => (r.tipo === 'salto' ? `…${r.cuantos}` : `${{ igual: ' ', sale: '-', entra: '+' }[r.tipo]}${r.texto}`))

it('muestra qué renglones salen y cuáles llegan', () => {
  expect(corto(diferencias('a\nb\nc', 'a\nb\nc'))).toEqual([' a', ' b', ' c'])
  expect(corto(diferencias('a\nb\nc', 'a\nB\nc'))).toEqual([' a', '-b', '+B', ' c'])
  expect(corto(diferencias('a\nc', 'a\nb\nc'))).toEqual([' a', '+b', ' c'])
  expect(corto(diferencias('x\na\ny\nb', 'a\nb\nz'))).toEqual(['-x', ' a', '-y', ' b', '+z'])
  expect(corto(diferencias('', 'hola'))).toEqual(['-', '+hola'])
  // si es enorme no se compara renglón por renglón, pero igual se ve qué cambió
  expect(corto(diferencias('a\n1\n2\nz', 'a\n3\n4\nz', 1))).toEqual([' a', '-1', '-2', '+3', '+4', ' z'])
})
it('junta lo igual que está lejos de los cambios', () => {
  const antes = Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n')
  const despues = antes.replace('l10', 'L10')
  expect(corto(resumir(diferencias(antes, despues), 2))).toEqual(['…8', ' l8', ' l9', '-l10', '+L10', ' l11', ' l12', '…7'])
})
