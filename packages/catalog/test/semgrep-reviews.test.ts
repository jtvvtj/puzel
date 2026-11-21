import { describe, expect, it } from 'vitest'

import { parseOsvReviews, parseSemgrepReviews } from '../src/semgrep-reviews'

describe('semgrep-reviews.yml', () => {
  it('exige motivo y fecha en cada revisión', () => {
    const ok = 'acme__app:\n  - rule: r.sqli\n    path: app/db.php\n    hash: abc\n    reason: consulta con constante, sin datos del usuario\n    reviewedAt: 2026-11-21\n'
    expect(parseSemgrepReviews(ok)['acme__app']).toHaveLength(1)
    expect(() => parseSemgrepReviews('acme__app:\n  - rule: r\n    path: a\n    hash: h\n')).toThrow()
    expect(parseSemgrepReviews('')).toEqual({})
  })
  it('un hallazgo real exige detail', () => {
    const base = 'a__b:\n  - id: GHSA-x\n    pkg: p\n    version: 1.0.0\n    verdict: real\n    reason: se usa en runtime sin parche\n    reviewedAt: 2026-11-21\n'
    expect(() => parseOsvReviews(base)).toThrow()
    expect(parseOsvReviews(base + '    detail: inyección en el parser de fechas\n')['a__b']).toHaveLength(1)
  })
})
