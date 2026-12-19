import { tmpdir } from 'node:os'
import { expect, it } from 'vitest'
import { propios, runAgent } from '../src/run'

it('el límite de tiempo corta al agente aunque corra con sus propios procesos', async () => {
  const t0 = Date.now()
  const [cmd, args] = propios('bash', ['-c', 'echo hola; trap "" TERM; sleep 30'])
  const r = await runAgent(cmd, args, tmpdir(), 0.02)
  expect(r.timedOut).toBe(true)
  expect(r.out).toContain('hola')
  expect(Date.now() - t0).toBeLessThan(10_000)
}, 40_000)

it('se da cuenta de que Puzel no arranca (una copia sin índices valía como «con Puzel»)', async () => {
  const { puzelArranca } = await import('../src/run')
  expect(puzelArranca()).toBe(true)
  expect(puzelArranca('/no/existe/puzel.mjs')).toBe(false)
}, 90_000)
