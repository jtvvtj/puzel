import { expect, it } from 'vitest'
import { Despierto } from '../src/despierto'

it('pide que no se duerma una sola vez, lo suelta, y no suelta lo que no pidió', () => {
  const hizo: string[] = []
  let n = 0
  const d = new Despierto({ start: (t) => (hizo.push(t), n++), stop: (id) => hizo.push(`suelta ${id}`) })
  d.poner(false)
  d.poner(true)
  d.poner(true)
  d.poner(false)
  d.poner(false)
  d.poner(true)
  d.poner(false)
  expect(hizo).toEqual(['prevent-app-suspension', 'suelta 0', 'prevent-app-suspension', 'suelta 1'])
})
