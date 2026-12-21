import { describe, expect, it } from 'vitest'
import { CATEGORIAS_NUEVAS } from '../src/categorias'
import { toRow } from '../src/index-row'
import { PROGRAMAS_BASE, programaBase } from '../src/programas-base'

describe('programas de base (versiones terminadas de build-your-own-x)', () => {
  it('cada uno una vez, con repo válido, tema y qué hace en español', () => {
    const repos = PROGRAMAS_BASE.map((p) => p.repo.toLowerCase())
    expect(new Set(repos).size).toBe(repos.length)
    for (const p of PROGRAMAS_BASE) {
      expect(p.repo).toMatch(/^[\w.-]+\/[\w.-]+$/)
      expect(p.tema.length).toBeGreaterThan(3)
      expect(p.que.length).toBeGreaterThan(20)
      expect(p.que.length).toBeLessThanOrEqual(240)
    }
  })
  it('son dos categorías: todos en «programas-base» y los de terminal también en «terminal»', () => {
    const base = CATEGORIAS_NUEVAS.find((c) => c.id === 'programas-base')!
    const terminal = CATEGORIAS_NUEVAS.find((c) => c.id === 'terminal')!
    expect(base.semillas).toHaveLength(PROGRAMAS_BASE.length)
    expect(terminal.semillas).toEqual(PROGRAMAS_BASE.filter((p) => p.terminal).map((p) => p.repo))
    expect(terminal.semillas).toContain('BurntSushi/ripgrep')
    expect(terminal.semillas).not.toContain('preactjs/preact')
  })
  it('la fila del índice lleva el qué hace en español (y solo para estos)', () => {
    expect(programaBase('burntsushi/RIPGREP')?.que).toMatch(/Busca un texto/)
    const e = { id: 'a__b', repo: 'BurntSushi/ripgrep', description: 'fast grep', homepage: null, kind: 'app', platforms: ['cli'], categories: [], stack: [], license: 'Unlicense', sources: ['curated'], metrics: { stars: 1, forks: 0, openIssues: 0, pushedAt: '2026-12-01T00:00:00Z', createdAt: null, primaryLanguage: 'Rust', latestRelease: null, headSha: null }, score: 50, tier: 'T1', top: false, ci: { state: 'none' }, security: { securityPolicy: false, dependencyBot: 'none', scorecard: null }, scoreBreakdown: {}, verify: null }
    expect(toRow(e as never).es).toMatch(/Busca un texto/)
    expect(toRow({ ...e, repo: 'otro/repo' } as never).es).toBeUndefined()
  })
})
