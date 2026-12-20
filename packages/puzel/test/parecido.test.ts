import sharp from 'sharp'
import { expect, it } from 'vitest'
import { parecido } from '../src/parecido'

const pagina = (fondo: string, bloques: [number, number, number, number, string][]) =>
  sharp({ create: { width: 800, height: 500, channels: 3, background: fondo } })
    .composite(bloques.map(([x, y, w, h, c]) => ({ input: { create: { width: w, height: h, channels: 3, background: c } }, left: x, top: y })))
    .png()
    .toBuffer()

it('dice que se parece si solo cambian los textos o un color, y que no si la página es otra', async () => {
  const original = await pagina('#ffffff', [[0, 0, 800, 60, '#111111'], [40, 100, 340, 300, '#dddddd'], [420, 100, 340, 300, '#dddddd']])
  const igual = await pagina('#ffffff', [[0, 0, 800, 60, '#1a1a1a'], [40, 100, 340, 300, '#d5d5d5'], [420, 100, 340, 300, '#dddddd']])
  const otra = await pagina('#0b0b0b', [[200, 150, 400, 80, '#ffffff']])
  expect(await parecido(original, igual)).toBeGreaterThan(90)
  expect(await parecido(original, otra)).toBeLessThan(40)
})
