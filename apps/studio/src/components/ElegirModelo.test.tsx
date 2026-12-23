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

describe('cómo se paga cada IA', () => {
  it('Codex y Claude Code van con la cuenta; las de OpenCode, según el modelo', () => {
    expect([codex, claude, ia('opencode', 'opencode/x-free'), ia('opencode', 'opencode-go/x'), ia('opencode', 'otro/x')].map(grupoDe)).toEqual(['cuenta', 'cuenta', 'gratis', 'plan', 'uso'])
  })
  it('el nombre del grupo sirve para las dos: no nombra a ninguna', () => {
    for (const x of Object.values(TEXTOS)) expect(x['pantalla-barrido.ia.cuenta']).not.toMatch(/claude|chatgpt|codex/i)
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

it('«Abrir en la terminal» no se ofrece con Codex: la terminal no encontraría esa conversación', () => {
  expect(['claude', 'opencode', 'codex'].map(sigueEnTerminal)).toEqual([true, true, false])
})
