import { describe, expect, it } from 'vitest'
import { computeScore, computeTier, exclusionReason, isVerifiedTier, licensePoints, recencyPoints, type ScoreInput } from '../src/score'

const NOW = new Date('2026-11-13T00:00:00Z')
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString()

const base: ScoreInput = {
  stars: 5000,
  forks: 500,
  pushedAt: daysAgo(3),
  isArchived: false,
  license: 'MIT',
  ci: 'success',
  securityPolicy: true,
  dependencyBot: 'renovate',
  latestReleaseAt: daysAgo(20),
  hasRelease: true,
  scorecard: 7,
  scorecardVulns: 10,
}

describe('exclusiones duras', () => {
  it('acepta un repo sano', () => expect(exclusionReason(base, NOW)).toBeNull())
  it('excluye archivados', () => expect(exclusionReason({ ...base, isArchived: true }, NOW)).toBe('archived'))
  it('excluye forks', () => expect(exclusionReason({ ...base, isFork: true }, NOW)).toBe('fork'))
  it('excluye sin licencia', () => expect(exclusionReason({ ...base, license: null }, NOW)).toBe('no-license'))
  it('NOASSERTION cuenta como licencia (archivo presente, no reconocido)', () => expect(exclusionReason({ ...base, license: 'NOASSERTION' }, NOW)).toBeNull())
  it('excluye sin push en más de 18 meses', () => {
    expect(exclusionReason({ ...base, pushedAt: daysAgo(549) }, NOW)).toBe('inactive')
    expect(exclusionReason({ ...base, pushedAt: daysAgo(540) }, NOW)).toBeNull()
  })
  it('excluye < 50 estrellas', () => {
    expect(exclusionReason({ ...base, stars: 49 }, NOW)).toBe('low-stars')
    expect(exclusionReason({ ...base, stars: 50 }, NOW)).toBeNull()
  })
  it('excluye vulnerabilidades críticas sin parche publicado', () => expect(exclusionReason({ ...base, criticalVulns: 1, criticalUnfixedVulns: 1 }, NOW)).toBe('critical-vulns'))
})

describe('computeScore', () => {
  it('está en 0..100 y el desglose suma el total', () => {
    const { score, breakdown } = computeScore(base, NOW)
    expect(score).toBeGreaterThanOrEqual(0)
    expect(score).toBeLessThanOrEqual(100)
    const sum = Object.values(breakdown).reduce((a, b) => a + b, 0)
    expect(Math.abs(Math.round(sum) - score)).toBeLessThanOrEqual(1)
  })
  it('máximo teórico = 100', () => {
    const { score } = computeScore({ ...base, stars: 200_000, forks: 50_000, scorecard: 10 }, NOW)
    expect(score).toBe(100)
  })
  it('repo mínimo apenas sobre el umbral queda bajo', () => {
    const { score } = computeScore({ ...base, stars: 50, forks: 0, pushedAt: daysAgo(500), license: 'NOASSERTION', ci: 'none', securityPolicy: false, dependencyBot: 'none', latestReleaseAt: null, hasRelease: false, scorecard: null, scorecardVulns: null }, NOW)
    expect(score).toBeLessThan(15)
  })
  it('las estrellas son monótonas (log)', () => {
    const s = (stars: number) => computeScore({ ...base, stars }, NOW).breakdown.stars!
    expect(s(50)).toBe(0)
    expect(s(500)).toBeGreaterThan(s(100))
    expect(s(50_000)).toBe(25)
    expect(s(500_000)).toBe(25)
  })
  it('Scorecard ausente vale 5 (neutro-bajo), no 0 ni 15', () => {
    expect(computeScore({ ...base, scorecard: null }, NOW).breakdown.scorecard).toBe(5)
    expect(computeScore({ ...base, scorecard: 10 }, NOW).breakdown.scorecard).toBe(15)
  })
  it('penaliza vulnerabilidades abiertas según Scorecard', () => {
    const clean = computeScore(base, NOW).score
    const dirty = computeScore({ ...base, scorecardVulns: 4 }, NOW)
    expect(dirty.breakdown.vulns).toBe(-6)
    expect(dirty.score).toBe(clean - 6)
  })
  it('CI rojo vale menos que verde y que pendiente', () => {
    const ci = (c: ScoreInput['ci']) => computeScore({ ...base, ci: c }, NOW).breakdown.ci!
    expect(ci('success')).toBeGreaterThan(ci('pending'))
    expect(ci('pending')).toBeGreaterThan(ci('failure'))
    expect(ci('failure')).toBeGreaterThan(ci('none'))
  })
})

describe('componentes', () => {
  it('licencias', () => {
    expect(licensePoints('MIT')).toBe(10)
    expect(licensePoints('AGPL-3.0')).toBe(8)
    expect(licensePoints('NOASSERTION')).toBe(3)
    expect(licensePoints(null)).toBe(0)
  })
  it('recencia escalonada', () => {
    expect(recencyPoints(10)).toBe(20)
    expect(recencyPoints(60)).toBe(16)
    expect(recencyPoints(120)).toBe(12)
    expect(recencyPoints(300)).toBe(7)
    expect(recencyPoints(500)).toBe(3)
    expect(recencyPoints(600)).toBe(0)
  })
})

describe('computeTier', () => {
  it('T0 bajo el umbral, T1 desde 60', () => {
    expect(computeTier({ score: 59 })).toBe('T0')
    expect(computeTier({ score: 60 })).toBe('T1')
  })
  it('T2 solo con build verificado (aunque el score sea bajo)', () => {
    expect(computeTier({ score: 40, verifiedBuildOk: true })).toBe('T2')
    expect(computeTier({ score: 95, verifiedBuildOk: false })).toBe('T1')
  })
  it('T3 requiere T2 + revisión manual', () => {
    expect(computeTier({ score: 90, verifiedBuildOk: true, reviewed: true })).toBe('T3')
    expect(computeTier({ score: 90, reviewed: true })).toBe('T1')
  })
  it('"verificado" solo T2/T3', () => {
    expect(isVerifiedTier('T1')).toBe(false)
    expect(isVerifiedTier('T2')).toBe(true)
    expect(isVerifiedTier('T3')).toBe(true)
  })
})
