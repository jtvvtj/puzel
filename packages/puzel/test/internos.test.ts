import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { esInterno, INTERNOS } from '../src/git'

/** La pantalla tiene su propia copia de la regla: se lee de ahí para que no se separen. */
const enPantalla = /esInterno = [^\n]+/.exec(readFileSync(new URL('../../../apps/studio/src/escritorio/scm/api.ts', import.meta.url), 'utf8'))?.[0]

it('la configuración de cada IA no cuenta como parte de la app, tampoco en la pantalla', () => {
  for (const x of ['.puzel', '.claude', '.codex', '.opencode']) {
    expect(INTERNOS).toContain(x)
    expect([x, `${x}/algo.toml`, `${x}-otra/a`, `src/${x}/a`].map(esInterno), x).toEqual([true, true, false, false])
  }
  for (const x of INTERNOS) expect(esInterno(x), x).toBe(true)
  expect(enPantalla).toBe(/esInterno = [^\n]+/.exec(readFileSync(new URL('../src/git.ts', import.meta.url), 'utf8'))?.[0])
})
