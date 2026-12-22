import { describe, expect, it } from 'vitest'
import type { IndexRow } from '../../../../../packages/catalog/src/index-format'
import { activeFilterCount, cleanDesc, cloneCommand, emptyFilters, filterRows, isVerified, licenseFamily, platformGroupsOf, relativeDate, repoHref, safeHref, scoreBreakdown, textosMarca } from './catalog'

const row = (o: Partial<IndexRow>): IndexRow => ({
  id: 'a__b',
  r: 'a/b',
  d: '',
  h: null,
  k: 'app',
  p: ['web'],
  c: [],
  s: [],
  l: 'MIT',
  st: 100,
  fo: 10,
  is: 0,
  pu: '2026-11-01',
  cr: '2020-01-01',
  lang: 'TypeScript',
  rel: null,
  sc: 50,
  t: 'T0',
  top: 0,
  ci: 'none',
  sec: { pol: 0, bot: 'none', ssf: null },
  v: null,
  sha: null,
  src: ['github-search'],
  sb: [10, 10, 0, 0, 10, 5, 5, 0, 0, 0],
  ...o,
})

describe('enlaces saneados', () => {
  it('solo acepta http(s)', () => {
    expect(safeHref('https://x.dev/a')).toBe('https://x.dev/a')
    expect(safeHref('http://x.dev')).toBe('http://x.dev/')
    expect(safeHref('javascript:alert(1)')).toBeNull()
    expect(safeHref('data:text/html,hi')).toBeNull()
    expect(safeHref('//x.dev')).toBeNull()
    expect(safeHref(null)).toBeNull()
  })
  it('repo con forma owner/repo', () => {
    expect(repoHref('vercel/next.js')).toBe('https://github.com/vercel/next.js')
    expect(repoHref('a/../b')).toBeNull()
    expect(repoHref('a/b/c')).toBeNull()
  })
  it('comando de clonado sin caracteres de shell', () => {
    expect(cloneCommand('vercel__next.js')).toBe('pnpm apps:clone vercel__next.js')
    expect(cloneCommand('a;rm -rf /')).toBeNull()
  })
})

describe('clasificación', () => {
  it('verificado solo T2/T3', () => {
    expect(['T0', 'T1', 'T2', 'T3'].map((t) => isVerified(t as IndexRow['t']))).toEqual([false, false, true, true])
  })
  it('familias de licencia', () => {
    expect(licenseFamily('MIT')).toBe('permissive')
    expect(licenseFamily('AGPL-3.0')).toBe('network')
    expect(licenseFamily('GPL-3.0')).toBe('copyleft')
    expect(licenseFamily('MPL-2.0')).toBe('weak')
    expect(licenseFamily(null)).toBe('other')
  })
  it('grupos de plataforma', () => {
    expect(platformGroupsOf(['ios', 'android', 'web'])).toEqual(['web', 'mobile'])
  })
  it('desglose con vulns como penalización', () => {
    const b = scoreBreakdown(row({ sb: [25, 20, 15, 10, 10, 5, 5, 5, 5, -4] }))
    expect(b).toHaveLength(10)
    expect(b.at(-1)).toMatchObject({ key: 'vulns', value: -4, max: -10 })
  })
})

describe('filtros y orden', () => {
  const rows = [
    row({ id: 'x', r: 'acme/shop', d: 'Tienda e-commerce', s: ['nextjs'], sc: 80, t: 'T1', st: 5 }),
    row({ id: 'y', r: 'acme/notes', d: 'Notas', s: ['expo'], p: ['ios', 'android'], sc: 40, l: 'GPL-3.0', st: 50 }),
    row({ id: 'z', r: 'zeta/chat', d: 'Chat', s: ['tauri'], p: ['desktop'], sc: 95, t: 'T2', top: 1, st: 1 }),
  ]
  it('búsqueda sin acentos y orden por score', () => {
    expect(filterRows(rows, { ...emptyFilters(), q: 'TIENDA' }, 'score').map((r) => r.id)).toEqual(['x'])
    expect(filterRows(rows, emptyFilters(), 'score').map((r) => r.id)).toEqual(['z', 'x', 'y'])
    expect(filterRows(rows, emptyFilters(), 'stars').map((r) => r.id)).toEqual(['y', 'x', 'z'])
  })
  it('plataforma, licencia, tier, score y top', () => {
    const f = emptyFilters()
    expect(filterRows(rows, { ...f, plats: new Set(['mobile']) }, 'score').map((r) => r.id)).toEqual(['y'])
    expect(filterRows(rows, { ...f, licFamilies: new Set(['copyleft']) }, 'score').map((r) => r.id)).toEqual(['y'])
    expect(filterRows(rows, { ...f, tiers: new Set(['T2', 'T3']) }, 'score').map((r) => r.id)).toEqual(['z'])
    expect(filterRows(rows, { ...f, minScore: 60, maxScore: 90 }, 'score').map((r) => r.id)).toEqual(['x'])
    expect(filterRows(rows, { ...f, onlyTop: true }, 'score').map((r) => r.id)).toEqual(['z'])
    expect(activeFilterCount({ ...f, onlyTop: true, minScore: 60, stacks: new Set(['a', 'b']) })).toBe(4)
  })
})

describe('formato', () => {
  it('quita shortcodes de emoji', () => {
    expect(cleanDesc(':house_with_garden: Open source home automation')).toBe('Open source home automation')
    expect(cleanDesc('Hora 10:30: ok')).toBe('Hora 10:30: ok')
  })
  it('fecha relativa', () => {
    const now = Date.parse('2026-11-14')
    expect(relativeDate('2026-11-14', now)).toBe('hoy')
    expect(relativeDate('2026-11-04', now)).toBe('hace 10 días')
    expect(relativeDate('2024-11-01', now)).toBe('hace 2 años')
  })
})

describe('textosMarca (revisión semanal)', () => {
  const t = (k: string, v?: Record<string, string | number>) => (v ? `${k}:${JSON.stringify(v)}` : k)
  it('archivada, licencia cambiada (a otra o a ninguna) y sin marca', () => {
    expect(textosMarca(null, t)).toEqual([])
    expect(textosMarca({ oculta: false, archivada: true, licenciaCambio: false, licencia: null }, t)).toEqual(['catalogo-inicio.marca.archivada'])
    expect(textosMarca({ oculta: false, archivada: false, licenciaCambio: true, licencia: 'GPL-3.0' }, t)).toEqual(['catalogo-inicio.marca.licencia:{"licencia":"GPL-3.0"}'])
    expect(textosMarca({ oculta: true, archivada: false, licenciaCambio: true, licencia: null }, t)).toEqual(['catalogo-inicio.marca.no_responde', 'catalogo-inicio.marca.sin_licencia'])
  })
})
