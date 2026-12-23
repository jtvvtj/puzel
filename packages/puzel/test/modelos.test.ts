import { chmodSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, expect, test } from 'vitest'
import { cobroDe } from '../src/gasto'
import { deLaLista, listarOpencode, modelosOpencode, nombreBonito, olvidarLista, OPENCODE_FIJOS, refrescar } from '../src/modelos'
import { validar } from '../src/taller'

const bin = mkdtempSync(join(tmpdir(), 'pz-modelos-'))
afterAll(() => rmSync(bin, { recursive: true, force: true }))
beforeEach(() => olvidarLista())

const SALIDA = [
  'opencode/big-pickle',
  'opencode/deepseek-v4.1-flash-free',
  'opencode/hy4-flash-free',
  'opencode/muse-ember-1.1-free',
  'opencode-go/glm-5.4',
  'opencode-go/hy4-flash',
  'opencode-go/iceman-contributor-free',
  'opencode-go/muse-ember-1.1',
  'anthropic/claude-sonnet-9',
  'opencode-go/../../etc',
  'opencode-go/x;rm -rf ~',
  '--model=malo',
  '\x1b[32mopencode-go/kimi-k3\x1b[0m',
].join('\n')

/** Un opencode de mentira: imprime la lista y anota en qué carpeta lo corrieron. */
function falso(nombre: string, cuerpo: string) {
  const f = join(bin, nombre)
  writeFileSync(f, `#!/bin/sh\n${cuerpo}\n`)
  chmodSync(f, 0o755)
  return f
}

test('de la lista solo quedan los gratis de OpenCode y los del plan Go, en orden', () => {
  expect(deLaLista(SALIDA)).toEqual([
    'opencode/muse-ember-1.1-free',
    'opencode/hy4-flash-free',
    'opencode-go/iceman-contributor-free',
    'opencode/deepseek-v4.1-flash-free',
    'opencode-go/muse-ember-1.1',
    'opencode-go/hy4-flash',
    'opencode-go/glm-5.4',
    'opencode-go/kimi-k3',
  ])
})

test('nombres en simple', () => {
    expect(nombreBonito('opencode-go/claude-haiku-5-5')).toBe('Claude Haiku 5.5')
  expect(nombreBonito('opencode-go/deepseek-v4.1-flash')).toBe('DeepSeek V4.1 Flash')
  expect(nombreBonito('opencode/muse-ember-1.1-free')).toBe('Muse Ember 1.1')
  expect(nombreBonito('opencode-go/kimi-k3.1-pro')).toBe('Kimi K3.1 Pro')
  expect(nombreBonito('opencode-go/glm-5.3-fast')).toBe('GLM 5.3 Fast')
  expect(nombreBonito('opencode-go/minimax-m3')).toBe('MiniMax M3')
  expect(nombreBonito('opencode/nemotron-3.5-super-vl-free')).toBe('Nemotron 3.5 Super VL')
})

test('un gratis que está en los dos aparece una sola vez', () => {
  expect(deLaLista('opencode/subq-savant-1.4-free\nopencode-go/subq-savant-1.4-free\nopencode-go/solo-go-free')).toEqual(['opencode-go/solo-go-free', 'opencode/subq-savant-1.4-free'])
})

test('pide la lista a opencode desde una carpeta vacía que después se borra', async () => {
  const marca = join(bin, 'donde.txt')
  const f = falso('opencode-bien', `pwd > ${marca}\nprintf '%s\\n' ${SALIDA.split('\n').map((l) => `'${l.replace(/'/g, '')}'`).join(' ')}`)
  const ids = await listarOpencode(f)
  expect(ids).toContain('opencode-go/glm-5.4')
  expect(ids).not.toContain('opencode/big-pickle')
  const { readFileSync, existsSync } = await import('node:fs')
  const donde = readFileSync(marca, 'utf8').trim()
  expect(donde).toMatch(/puzel-modelos-/)
  expect(existsSync(donde)).toBe(false)
  expect(readdirSync(tmpdir()).filter((x) => x.startsWith('puzel-modelos-') && join(tmpdir(), x) === donde)).toHaveLength(0)
})

test('si opencode falla o no da nada, queda la lista fija', async () => {
  await refrescar(falso('opencode-malo', 'exit 3'))
  expect(modelosOpencode().map((m) => m.id)).toEqual(OPENCODE_FIJOS)
  await refrescar(falso('opencode-vacio', 'echo nada'))
  expect(modelosOpencode().map((m) => m.id)).toEqual(OPENCODE_FIJOS)
  await refrescar(join(bin, 'no-existe'))
  expect(modelosOpencode().map((m) => m.id)).toEqual(OPENCODE_FIJOS)
})

test('solo se acepta un modelo de la lista conocida', async () => {
  const base = { tipo: 'tienda', nombre: 'Mi tienda', agente: 'opencode' }
  expect(() => validar({ ...base, modelo: 'opencode-go/glm-5.4' })).toThrow('Elige quién la construye.')
  await refrescar(falso('opencode-lista', `echo opencode/muse-ember-1.1-free; echo opencode-go/glm-5.4`))
  expect(validar({ ...base, modelo: 'opencode-go/glm-5.4' }).modelo).toBe('opencode-go/glm-5.4')
  for (const malo of ['opencode/big-pickle', 'opencode-go/../../x', 'anthropic/claude-sonnet-9', 'opencode-go/kimi-k3', '--help', '']) expect(() => validar({ ...base, modelo: malo })).toThrow('Elige quién la construye.')
  // una falla después no borra la última lista buena
  await refrescar(falso('opencode-malo2', 'exit 1'))
  expect(validar({ ...base, modelo: 'opencode-go/glm-5.4' }).modelo).toBe('opencode-go/glm-5.4')
  // Claude: los tres alias, nada más
  for (const m of ['haiku', 'sonnet', 'opus']) expect(validar({ ...base, agente: 'claude', modelo: m }).modelo).toBe(m)
  expect(() => validar({ ...base, agente: 'claude', modelo: 'claude-opus-5-5' })).toThrow('Elige quién la construye.')
  expect(() => validar({ ...base, agente: 'claude', modelo: 'opencode-go/glm-5.4' })).toThrow('Elige quién la construye.')
})

test('el cobro sale bien para los modelos nuevos', () => {
  expect(cobroDe('opencode', 'opencode/deepseek-v4.1-flash-free')).toBe('gratis')
  expect(cobroDe('opencode', 'opencode-go/glm-5.4')).toBe('plan')
  expect(cobroDe('claude', 'opus')).toBe('cuenta')
  expect(modelosOpencode().every((m) => /, (gratis|con tu plan OpenCode Go)$/.test(m.titulo))).toBe(true)
})
