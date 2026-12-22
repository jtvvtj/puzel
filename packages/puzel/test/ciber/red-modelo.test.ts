import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, expect, it } from 'vitest'
import { lanzarAtaque } from '../../src/ciber/enjambre'
import { redDelModelo } from '../../src/ciber/red-modelo'

const base = mkdtempSync(join(tmpdir(), 'puzel-red-modelo-'))
afterAll(() => rmSync(base, { recursive: true, force: true }))
const con = (catalogo: unknown): NodeJS.ProcessEnv => {
  const c = mkdtempSync(join(base, 'cache-'))
  mkdirSync(join(c, 'opencode'))
  writeFileSync(join(c, 'opencode', 'models.json'), JSON.stringify(catalogo))
  return { XDG_CACHE_HOME: c }
}
const go = (api: string, mas = {}) => ({ 'opencode-go': { api, models: { bueno: { id: 'bueno', ...mas }, otro: { id: 'otro' } } }, openai: { api: 'https://api.openai.com/v1', models: {} } })

it('solo los servidores del modelo, y en el catálogo prestado solo ese modelo', () => {
  const r = redDelModelo('opencode-go/bueno', con(go('https://opencode.ai/inference/go/openai/v1')))
  expect(r.solo).toEqual(['opencode.ai'])
  const c = JSON.parse(r.archivos['.cache/opencode/models.json']!)
  expect(Object.keys(c)).toEqual(['opencode-go'])
  expect(Object.keys(c['opencode-go'].models)).toEqual(['bueno'])
  expect(r.env.OPENCODE_DISABLE_MODELS_FETCH).toBe('1')
})

it('si el catálogo manda a otro servidor, o no se sabe a cuál, falla con un aviso en vez de abrir la red', () => {
  for (const c of [go('https://otro.example.com/v1'), go('http://opencode.ai/v1'), go('https://opencode.ai:8443/v1'), go(''), go('https://opencode.ai/v1', { provider: { api: 'https://otro.example.com/v1' } })])
    expect(() => redDelModelo('opencode-go/bueno', con(c))).toThrow('No sé con certeza')
  expect(() => redDelModelo('openai/gpt', con(go('https://opencode.ai/v1')))).toThrow('No sé con certeza')
  expect(() => redDelModelo('opencode-go/nuevo', con(go('https://opencode.ai/v1')))).toThrow('Ábrelo una vez')
  expect(() => redDelModelo('opencode-go/constructor', con(go('https://opencode.ai/v1')))).toThrow('Ábrelo una vez')
  expect(() => redDelModelo('opencode-go/bueno', { XDG_CACHE_HOME: join(base, 'no-hay') })).toThrow('Ábrelo una vez')
})

it('el ataque no llega a empezar con un modelo sin servidor conocido', () => {
  const plan = { id: 'x', creado: '', destino: 'copia' as const, modelo: 'openai/gpt', agentes: 1, gastoUsd: 1, minutos: 1, autorizada: null }
  expect(() => lanzarAtaque(mkdtempSync(join(base, 'app-')), plan)).toThrow('No sé con certeza')
})
