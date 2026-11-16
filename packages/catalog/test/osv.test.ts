import { describe, expect, it } from 'vitest'
import { hasFix, osvPenalty, osvQueryBatch, purlsFromSbom, resolveSeverities, severityOf, summarize, type VulnInfo } from '../src/osv'
import { computeScore, exclusionReason, type ScoreInput } from '../src/score'

const sbom = {
  sbom: {
    packages: [
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:npm/next@14.1.0' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:npm/%40babel/core@7.24.0' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:npm/react@%5E18.2.0' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:pypi/django@>=4' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:github/actions/checkout@v4' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:npm/lodash' }] },
      { externalRefs: [{ referenceType: 'purl', referenceLocator: 'pkg:npm/next@14.1.0' }] },
      { externalRefs: [{ referenceType: 'cpe', referenceLocator: 'cpe:2.3:a:x' }] },
    ],
  },
}

const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('OSV', () => {
  it('solo purls con versión exacta, sin duplicados ni GitHub Actions', () => {
    expect(purlsFromSbom(sbom)).toEqual(['pkg:npm/next@14.1.0', 'pkg:npm/%40babel/core@7.24.0'])
    expect(purlsFromSbom({})).toEqual([])
  })
  it('detecta si hay versión corregida', () => {
    expect(hasFix({ affected: [{ ranges: [{ events: [{ introduced: '0' }, { fixed: '2.0.0' }] }] }] })).toBe(true)
    expect(hasFix({ affected: [{ ranges: [{ events: [{ introduced: '0' }] }] }] })).toBe(false)
    expect(hasFix({})).toBe(false)
  })
  it('severidad desde GHSA', () => {
    expect(severityOf({ database_specific: { severity: 'CRITICAL' } })).toBe('CRITICAL')
    expect(severityOf({ database_specific: { severity: 'medium' } })).toBe('MODERATE')
    expect(severityOf({})).toBe('UNKNOWN')
  })
  it('querybatch en tandas y mapea resultados por purl', async () => {
    const bodies: { queries: unknown[] }[] = []
    const fetchFn = async (_url: string, init?: RequestInit) => {
      const b = JSON.parse(String(init?.body)) as { queries: unknown[] }
      bodies.push(b)
      return jsonRes({ results: b.queries.map((_, i) => (i === 0 ? { vulns: [{ id: 'GHSA-1' }] } : {})) })
    }
    const purls = Array.from({ length: 1500 }, (_, i) => `pkg:npm/p${i}@1.0.0`)
    const hits = await osvQueryBatch(purls, fetchFn)
    expect(bodies.map((b) => b.queries.length)).toEqual([1000, 500])
    expect([...hits.keys()]).toEqual(['pkg:npm/p0@1.0.0', 'pkg:npm/p1000@1.0.0'])
  })
  it('resuelve severidades usando la caché', async () => {
    const asked: string[] = []
    const cache: Record<string, VulnInfo> = { 'GHSA-old': { s: 'LOW', fix: true } }
    const fetchFn = async (url: string) => {
      asked.push(url)
      if (url.endsWith('GHSA-x')) return jsonRes({ database_specific: { severity: 'HIGH' }, affected: [{ ranges: [{ events: [{ introduced: '0' }, { fixed: '1.2.3' }] }] }] })
      return jsonRes({}, 404)
    }
    await resolveSeverities(['GHSA-old', 'GHSA-x', 'GHSA-x', 'GHSA-gone'], cache, fetchFn, 2)
    expect(asked).toHaveLength(2)
    expect(cache).toEqual({ 'GHSA-old': { s: 'LOW', fix: true }, 'GHSA-x': { s: 'HIGH', fix: true }, 'GHSA-gone': { s: 'UNKNOWN', fix: false } })
  })
  it('resume por repo con ids distintos', () => {
    const hits = new Map([
      ['a', ['V1', 'V2']],
      ['b', ['V2', 'V3']],
    ])
    const s = summarize(['a', 'b', 'c'], hits, { V1: { s: 'CRITICAL', fix: false }, V2: { s: 'HIGH', fix: true }, V3: { s: 'LOW', fix: true } }, true, new Date('2026-11-01'))
    expect(s).toEqual({ deps: 3, total: 3, critical: 1, high: 1, criticalUnfixed: 1, sbom: true, fetchedAt: '2026-11-01T00:00:00.000Z' })
    expect(osvPenalty(s)).toBe(-6)
    expect(osvPenalty({ critical: 4, high: 3 })).toBe(-10)
    expect(osvPenalty(null)).toBeNull()
  })
  it('score: OSV reemplaza a Scorecard en la penalización; solo las críticas sin parche excluyen', () => {
    const now = new Date('2026-11-13')
    const base: ScoreInput = {
      stars: 1000, forks: 100, pushedAt: '2026-11-01', isArchived: false, license: 'MIT', ci: 'success', securityPolicy: false,
      dependencyBot: 'none', latestReleaseAt: null, hasRelease: false, scorecard: null, scorecardVulns: 2,
    }
    expect(computeScore(base, now).breakdown.vulns).toBe(-8)
    expect(computeScore({ ...base, criticalVulns: 0, highVulns: 2 }, now).breakdown.vulns).toBe(-2)
    expect(exclusionReason({ ...base, criticalVulns: 3, criticalUnfixedVulns: 0 }, now)).toBeNull()
    expect(computeScore({ ...base, criticalVulns: 3, criticalUnfixedVulns: 0 }, now).breakdown.vulns).toBe(-10)
    expect(exclusionReason({ ...base, criticalVulns: 1, criticalUnfixedVulns: 1 }, now)).toBe('critical-vulns')
    expect(exclusionReason({ ...base, criticalVulns: null }, now)).toBeNull()
  })
})
