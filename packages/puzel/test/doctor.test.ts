import { expect, it } from 'vitest'
import { formatRevision, revisar } from '../src/doctor'

it('dice qué falta y separa lo imprescindible de lo que solo ayuda', () => {
  expect(revisar().map((r) => r.que)).toContain('Aislamiento')
  expect(formatRevision([{ que: 'Node', bien: false, detalle: 'x' }])).toContain('Falta lo marcado')
  expect(formatRevision([{ que: 'Navegador', bien: null, detalle: 'x' }])).toContain('Puzel puede trabajar')
})
