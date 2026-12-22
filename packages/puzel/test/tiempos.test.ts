import { expect, it } from 'vitest'
import { anotarTiempo, avanceDe, estimar, mediana, parecidas, textoFalta, type Tiempo } from '../src/tiempos'
import { SEMILLA_TIEMPOS } from '../src/tiempos-semilla'
import { etapasDe, PASOS, PASOS_BASE } from '../src/taller'

const MIN = 60_000

it('anota cada paso: cambia de paso en la misma vuelta, cierra al terminar y descarta lo que se cortó', () => {
  let ts = anotarTiempo([], { proceso: 'copiar', fase: 'trabajando', paso: 0 }, { fase: 'trabajando', paso: 0, proceso: 'copiar' }, 0)
  expect(ts).toEqual([{ proceso: 'copiar', paso: 0, desde: 0, vez: 0 }])
  // otro dato sin cambio de paso no abre otro tramo
  expect(anotarTiempo(ts, { paso: 0 }, { fase: 'trabajando', paso: 0, proceso: 'copiar' }, 5)).toEqual(ts)
  ts = anotarTiempo(ts, { fase: 'probando', paso: 1 }, { fase: 'probando', paso: 1, proceso: 'copiar', tam: 3 }, 2 * MIN)
  expect(ts).toEqual([{ proceso: 'copiar', paso: 0, desde: 0, vez: 0, hasta: 2 * MIN }, { proceso: 'copiar', paso: 1, desde: 2 * MIN, vez: 0, tam: 3 }])
  // esperar que la persona revise la copia también es terminar
  ts = anotarTiempo(ts, { fase: 'detenida', pausa: 'copia' }, { fase: 'detenida', paso: 1, proceso: 'copiar' }, 3 * MIN)
  expect(ts.at(-1)).toMatchObject({ paso: 1, hasta: 3 * MIN, fin: true })
  // detenerla: ese tramo no dice cuánto tarda
  ts = anotarTiempo(ts, { proceso: 'arreglar' }, { fase: 'detenida', paso: 1, proceso: 'arreglar' }, 4 * MIN)
  ts = anotarTiempo(ts, { fase: 'trabajando', paso: 1 }, { fase: 'trabajando', paso: 1, proceso: 'arreglar' }, 4 * MIN)
  expect(ts).toHaveLength(3)
  ts = anotarTiempo(ts, { fase: 'detenida' }, { fase: 'detenida', paso: 1, proceso: 'arreglar' }, 5 * MIN)
  expect(ts).toHaveLength(2)
  // un tramo que quedó abierto (se apagó el computador) se descarta al empezar otra vuelta
  ts = anotarTiempo(ts, { fase: 'trabajando', proceso: 'arreglar' }, { fase: 'trabajando', paso: 2, proceso: 'arreglar' }, 6 * MIN)
  ts = anotarTiempo(ts, { proceso: 'arreglar' }, { fase: 'detenida', paso: 2, proceso: 'arreglar' }, 9 * MIN)
  expect(ts).toHaveLength(2)
  expect(ts.every((x) => x.hasta !== undefined)).toBe(true)
})

it('mediana y tamaños parecidos', () => {
  expect(mediana([])).toBeNull()
  expect(mediana([3, 1, 2])).toBe(2)
  expect(mediana([4, 1, 2, 3])).toBe(2.5)
  const xs = [{ tam: 1 }, { tam: 2 }, { tam: 50 }, { tam: 60 }, { tam: 70 }, {}]
  expect(parecidas(xs, 55).map((x) => x.tam).sort((a, b) => a! - b!)).toEqual([50, 60, 70])
  expect(parecidas(xs)).toHaveLength(6)
})

it('estima con la mediana de ese mismo paso en apps anteriores, y lo que lleva en el paso de ahora', () => {
  // dos copias anteriores: bajar 2 y 4 min, armar 1 y 3 min
  // dos cambios anteriores: «Reviso» 2 y 4 min, «La pruebo» 1 y 3 min
  const vieja = (vez: number, bajar: number, armar: number): Tiempo[] => [
    { proceso: 'cambiar', paso: 3, desde: vez, hasta: vez + bajar * MIN, vez },
    { proceso: 'cambiar', paso: 4, desde: vez + bajar * MIN, hasta: vez + (bajar + armar) * MIN, vez, fin: true },
  ]
  const historia = [...vieja(1e6, 2, 1), ...vieja(2e6, 4, 3)]
  const ahora = 1e9
  const actual: Tiempo[] = [{ proceso: 'cambiar', paso: 3, desde: ahora - MIN, vez: ahora - MIN }]
  // reviso: mediana 3, lleva 1 → 2; armar: mediana 2 → 4
  expect(estimar(historia, actual, ahora, [])).toBeCloseTo(4)
  // ya en el último paso, pasado de la mediana: queda un poquito, nunca cero ni negativo
  const ultimo: Tiempo[] = [{ ...actual[0]!, hasta: ahora }, { proceso: 'cambiar', paso: 4, desde: ahora, vez: ahora - MIN }]
  expect(estimar(historia, ultimo, ahora + 10 * MIN, [])).toBeCloseTo(0.2)
  // sin pasos medidos: el proceso entero, de la calibración
  const copia: Tiempo[] = [{ proceso: 'copiar', paso: 0, desde: ahora - MIN, vez: ahora - MIN }]
  expect(estimar([], copia, ahora, [{ proceso: 'copiar', minutos: 5 }, { proceso: 'copiar', minutos: 7 }, { proceso: 'copiar', minutos: 9 }])).toBeCloseTo(6)
  // con la semilla de verdad, una copia ya tiene estimación; crear una app nueva, todavía no
  expect(estimar([], copia, ahora)).toBeGreaterThan(0)
  expect(estimar([], [{ proceso: 'crear', paso: 0, desde: ahora, vez: ahora }], ahora)).toBeNull()
})

it('la semilla sale de la calibración y es razonable', () => {
  expect(SEMILLA_TIEMPOS.filter((x) => x.proceso === 'copiar').length).toBeGreaterThan(10)
  expect(mediana(SEMILLA_TIEMPOS.filter((x) => x.proceso === 'arreglar').map((x) => x.minutos))).toBeGreaterThan(5)
  expect(SEMILLA_TIEMPOS.every((x) => x.minutos > 0 && x.minutos < 120)).toBe(true)
})

it('dice el paso, de cuántos, y cuánto falta siempre como aproximado', () => {
  expect(textoFalta(null)).toBe('todavía no sé cuánto tarda')
  expect(textoFalta(0.2)).toBe('falta ~1 min aprox.')
  expect(textoFalta(5.4)).toBe('faltan ~5 min aprox.')
  expect(textoFalta(72)).toBe('faltan ~1 h 10 min aprox.')
  expect(textoFalta(121)).toBe('faltan ~2 h aprox.')
  const tiempos: Tiempo[] = [{ proceso: 'arreglar', paso: 2, desde: 0, vez: 0 }]
  expect(avanceDe({ fase: 'trabajando', paso: 2, tiempos }, [], [0, 1, 2, 3, 4], 0)).toMatchObject({ proceso: 'arreglar', n: 3, de: 5 })
  expect(avanceDe({ fase: 'trabajando', paso: 2, tiempos }, [], [0, 1, 2, 3, 4], 0)!.falta).toMatch(/aprox\.$/)
  expect(avanceDe({ fase: 'lista', paso: 2, tiempos }, [], [0, 1, 2, 3, 4], 0)).toBeNull()
})

it('«paso n de m» sale de la misma lista que ve la persona en «Tu app», y la copia dice que su tiempo es solo de la copia', () => {
  const pagina = etapasDe({ tipo: 'pagina' })
  expect(pagina.map((e) => e.texto)).toEqual([PASOS[0], PASOS[2], PASOS[3], PASOS[4]])
  const cambio = avanceDe({ fase: 'trabajando', paso: 2, tiempos: [{ proceso: 'cambiar', paso: 2, desde: 0, vez: 0 }] }, [], pagina.map((e) => e.paso), 0)!
  expect([cambio.n, cambio.de]).toEqual([2, 4])
  expect(pagina[cambio.n - 1]!.paso).toBe(2)
  // copiando: la lista es la de una app que parte de otra, y la copia es su primer paso
  const base = etapasDe({ tipo: 'otra', origen: { repo: 'a/b' } })
  expect(base.map((e) => e.texto)).toEqual([...PASOS_BASE])
  const copia = avanceDe({ fase: 'probando', paso: 0, tiempos: [{ proceso: 'copiar', paso: 0, desde: 0, vez: 0 }] }, [], base.map((e) => e.paso), 0)!
  expect([copia.n, copia.de, base[copia.n - 1]!.texto]).toEqual([1, 5, 'Copio la original completa'])
  expect(copia.falta).toMatch(/^la copia: faltan? ~\d+ min aprox\.$/)
  // al arreglarla sigue la misma lista: «Conecto sus datos» es el 3 de 5, y lo que falta llega hasta el final
  const arreglo = avanceDe({ fase: 'trabajando', paso: 2, tiempos: [{ proceso: 'arreglar', paso: 2, desde: 0, vez: 0 }] }, [], base.map((e) => e.paso), 0)!
  expect([arreglo.n, arreglo.de, base[arreglo.n - 1]!.texto]).toEqual([3, 5, 'Conecto sus datos'])
  expect(arreglo.falta).not.toMatch(/copia/)
})

it('el número de paso no retrocede al final de un trabajo (la revisión marca el 5 antes que el 4)', () => {
  let ts: Tiempo[] = []
  const etapas = [0, 1, 2, 3, 4]
  ts = anotarTiempo(ts, { proceso: 'crear' }, { fase: 'trabajando', paso: 2, proceso: 'crear' }, 0)
  ts = anotarTiempo(ts, { fase: 'probando', paso: 4 }, { fase: 'probando', paso: 4, proceso: 'crear' }, 10)
  expect(avanceDe({ fase: 'probando', paso: 4, tiempos: ts }, [], etapas, 11)).toMatchObject({ n: 5, de: 5 })
  ts = anotarTiempo(ts, { paso: 3 }, { fase: 'probando', paso: 3, proceso: 'crear' }, 20)
  expect(avanceDe({ fase: 'probando', paso: 3, tiempos: ts }, [], etapas, 21)).toMatchObject({ n: 5, de: 5 })
  // una vuelta nueva (otro trabajo) sí parte de nuevo
  ts = anotarTiempo(ts, { proceso: 'cambiar', paso: 2 }, { fase: 'trabajando', paso: 2, proceso: 'cambiar' }, 30)
  expect(avanceDe({ fase: 'trabajando', paso: 2, tiempos: ts }, [], etapas, 31)).toMatchObject({ n: 3 })
})
