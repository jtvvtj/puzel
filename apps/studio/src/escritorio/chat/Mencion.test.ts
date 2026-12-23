import { expect, it } from 'vitest'
import { arrobaEn, ponMencion } from './Mencion'

it('«@» abre la lista salvo en un correo', () => {
  expect(arrobaEn('@', 1)).toEqual({ desde: 0, hasta: 1, busca: '' })
  expect(arrobaEn('mira @src/pa', 12)).toEqual({ desde: 5, hasta: 12, busca: 'src/pa' })
  expect(arrobaEn('uno\n@b resto', 6)).toMatchObject({ desde: 4, busca: 'b' })
  expect(arrobaEn('请看@', 3)).toMatchObject({ desde: 2, busca: '' })
  expect(arrobaEn('(@a', 3)).toMatchObject({ busca: 'a' })
  for (const [t, c] of [['yo@correo', 9], ['mira @a ', 8], ['hola', 4], ['@abc', 0]] as const) expect(arrobaEn(t, c), t).toBeNull()
})
it('al elegir, la ruta queda escrita y el cursor después', () => {
  const a = arrobaEn('mira @pa y dime', 8)!
  const r = ponMencion('mira @pa y dime', a, 'src/page.tsx')
  expect(r.texto).toBe('mira @src/page.tsx y dime')
  expect(r.texto.slice(r.cursor)).toBe('y dime')
})
