import { describe, expect, it } from 'vitest'
import { migrarClavesViejas } from './claves-viejas'

const almacen = (o: Record<string, string>) => {
  const m = new Map(Object.entries(o))
  return {
    m,
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

describe('migrarClavesViejas', () => {
  it('pasa tgh-… y tgh:… a puzel-… y puzel:… sin pisar lo nuevo', () => {
    const s = almacen({ 'tgh-theme': 'dark', 'tgh:canvas:current': 'p1', 'tgh-pm': 'npm', 'puzel-pm': 'bun', 'puzel-idioma': 'en', otra: 'x' })
    expect(migrarClavesViejas(s)).toBe(3)
    expect(Object.fromEntries(s.m)).toEqual({ 'puzel-theme': 'dark', 'puzel:canvas:current': 'p1', 'puzel-pm': 'bun', 'puzel-idioma': 'en', otra: 'x' })
    expect(migrarClavesViejas(s)).toBe(0)
  })
})
