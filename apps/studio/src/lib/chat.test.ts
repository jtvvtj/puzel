import { expect, it } from 'vitest'
import { terminoAhora } from './chat'

it('se nota al terminar cada respuesta, también la primera de una conversación nueva', () => {
  const a = (n: number) => ({ conv: 'a', n })
  expect(terminoAhora(a(0), a(4))).toBe(true)
  expect(terminoAhora(a(4), a(9))).toBe(true)
  // abrir una con respuestas viejas, cambiar de conversación o que no pase nada no es terminar
  expect([terminoAhora(null, a(4)), terminoAhora({ conv: 'b', n: 4 }, a(9)), terminoAhora(a(4), a(4)), terminoAhora(null, a(0))]).toEqual([false, false, false, false])
})
