import { expect, it } from 'vitest'
import { marcasDe } from './margen-git'

it('marca lo agregado, lo cambiado y dónde se borró, como VS Code', () => {
  expect(marcasDe('a\nb\nc\n', 'a\nb\nc\n')).toEqual([])
  expect(marcasDe('a\nb\nc\n', 'a\nnuevo\nb\nc\n')).toEqual([[2, 'nuevo']])
  expect(marcasDe('a\nb\nc\n', 'a\nB\nc\n')).toEqual([[2, 'cambiado']])
  expect(marcasDe('a\nb\nc\n', 'a\nc\n')).toEqual([[2, 'borrado']])
})
