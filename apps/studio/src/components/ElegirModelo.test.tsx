/** Codex es una IA más: se paga con la cuenta, como Claude Code, y su conversación del chat no se ofrece en la terminal. */
import { afterEach, describe, expect, it } from 'vitest'
import { sigueEnTerminal } from '@/lib/chat'
import { TEXTOS, useIdioma } from '@/lib/idioma'
import { grupoDe } from './ElegirModelo'
import { COBRO } from './QuienConstruye'

const ia = (agente: string, modelo: string) => ({ agente, modelo, programa: agente, titulo: modelo })
const codex = ia('codex', 'gpt-6-luna')
const claude = ia('claude', 'haiku')

afterEach(() => useIdioma.getState().poner('es'))

describe('cada IA en su grupo', () => {
  it('Claude y Codex tienen el suyo; las de OpenCode, según el modelo', () => {
    expect([codex, claude, ia('opencode', 'opencode/x-free'), ia('opencode', 'opencode-go/x'), ia('opencode', 'otro/x'), ia('opencode', 'local/ollama-11434/x-free')].map(grupoDe)).toEqual(['codex', 'claude', 'gratis', 'plan', 'uso', 'local'])
  })
  it('el nombre del grupo dice qué programa es, en los tres idiomas', () => {
    for (const x of Object.values(TEXTOS)) for (const [g, n] of [['claude', /^Claude/], ['codex', /^Codex.*ChatGPT/], ['gratis', /^OpenCode/], ['plan', /^OpenCode Go/]] as const) expect(x[`pantalla-barrido.ia.${g}`]).toMatch(n)
  })
  it('lo que se descuenta con Codex es de la cuenta de ChatGPT, no de la de Claude', () => {
    for (const i of ['es', 'en', 'zh'] as const) {
      useIdioma.getState().poner(i)
      expect(COBRO(codex)).toMatch(/ChatGPT/)
      expect(COBRO(codex)).not.toMatch(/Claude/)
      expect(COBRO(claude)).toMatch(/Claude/)
    }
  })
})

it('una IA de este computador dice que es gratis y que nada sale, y no se sigue en la terminal', () => {
  for (const i of ['es', 'en', 'zh'] as const) {
    useIdioma.getState().poner(i)
    expect(COBRO(ia('opencode', 'local/ollama-11434/qwen3:8b'))).toBe(TEXTOS[i]['ia-local.cobro'])
  }
  expect(sigueEnTerminal('opencode', 'local/ollama-11434/qwen3:8b')).toBe(false)
})

it('«Abrir en la terminal» no se ofrece con Codex: la terminal no encontraría esa conversación', () => {
  expect(['claude', 'opencode', 'codex'].map((x) => sigueEnTerminal(x))).toEqual([true, true, false])
})
