import { describe, expect, it } from 'vitest'
import { elegir } from '../src/bases'

describe('qué apps puede copiar Puzel', () => {
  it('una app de Vite con React sirve; una hecha en Vue que trae React de ayudante no', () => {
    expect(elegir(['index.html', 'src/main.tsx'], { 'package.json': { dependencies: { react: '19', vite: '7' } } })).toEqual({ forma: 'vite-react', carpeta: '' })
    expect(elegir(['index.html', 'src/main.ts'], { 'package.json': { dependencies: { react: '19', vue: '3', vite: '7' } } })).toBeNull()
    expect(elegir(['index.html'], { 'package.json': { dependencies: { react: '19', svelte: '5', vite: '7' } } })).toBeNull()
  })
})
