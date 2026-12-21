import { describe, expect, it } from 'vitest'
import { dichoComputador } from './computador'

describe('dichoComputador', () => {
  it('dice que está listo cuando no falta nada', () => expect(dichoComputador([{ que: 'Node', bien: true }])).toBe('Tu computador está listo'))
  it('dice qué falta, con su nombre simple', () => {
    expect(dichoComputador([{ que: 'Node', bien: true }, { que: 'git', bien: null }])).toBe('Falta: Historial de versiones (git)')
    expect(dichoComputador([{ que: 'git', bien: null }, { que: 'pnpm', bien: null }])).toBe('Faltan: Historial de versiones (git) y Instalador de partes (pnpm)')
    expect(dichoComputador([{ que: 'git', bien: null }, { que: 'pnpm', bien: null }, { que: 'Otra', bien: null }])).toBe('Faltan: Historial de versiones (git) y 2 cosas más')
  })
  it('si algo está mal, dice que hay que arreglarlo', () => expect(dichoComputador([{ que: 'Aislamiento', bien: false }])).toBe('Por arreglar: Tus otros archivos, protegidos'))
})
