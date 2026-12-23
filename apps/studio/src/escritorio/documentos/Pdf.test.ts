import { describe, expect, it } from 'vitest'
import { colocar, laQueSeVe, nitidez, paginaEn, paso, SEPARA } from './pdf-medidas'

const ms = [{ ancho: 100, alto: 200 }, { ancho: 300, alto: 100 }, { ancho: 100, alto: 200 }]
describe('páginas de un PDF', () => {
  it('van una bajo otra, con su tamaño', () => {
    const c = colocar(ms, 2)
    expect(c.arriba).toEqual([SEPARA, SEPARA * 2 + 400, SEPARA * 3 + 600])
    expect(c.total).toBe(SEPARA * 4 + 1000)
    expect(c.anchoMayor).toBe(600)
  })
  it('sabe qué página hay a cada altura', () => {
    const { arriba } = colocar(ms, 1)
    expect([-5, 0, 211, 224, 335, 336, 9999].map((y) => paginaEn(arriba, y))).toEqual([0, 0, 0, 1, 1, 2, 2])
  })
  it('dice la que más se ve', () => {
    const { arriba } = colocar(ms, 1)
    expect(laQueSeVe(arriba, ms, 1, 0, 250)).toBe(0)
    expect(laQueSeVe(arriba, ms, 1, 180, 200)).toBe(1)
    expect(laQueSeVe(arriba, ms, 1, 348, 200)).toBe(2)
  })
  it('acerca y aleja por pasos redondos, con tope', () => {
    expect(paso(1.13, true)).toBe(1.25)
    expect(paso(1.13, false)).toBe(1)
    expect(paso(1, true)).toBe(1.25)
    expect(paso(5, true)).toBe(5)
    expect(paso(0.05, false)).toBe(0.1)
  })
  it('un canvas nunca pasa del tope', () => {
    expect(nitidez(800, 1100, 3)).toBe(2)
    const n = nitidez(4000, 5600, 2)
    expect(4000 * n * 5600 * n).toBeLessThanOrEqual(16_000_001)
    expect(nitidez(10, 100_000, 1) * 100_000).toBeLessThanOrEqual(16_000)
  })
})
