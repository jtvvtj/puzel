import { describe, expect, it } from 'vitest'

import { parseSemgrepReviews } from '../src/semgrep-reviews'

describe('semgrep-reviews.yml', () => {
  it('exige motivo y fecha en cada revisión', () => {
    const ok = 'acme__app:\n  - rule: r.sqli\n    path: app/db.php\n    hash: abc\n    reason: consulta con constante, sin datos del usuario\n    reviewedAt: 2026-11-21\n'
    expect(parseSemgrepReviews(ok)['acme__app']).toHaveLength(1)
    expect(() => parseSemgrepReviews('acme__app:\n  - rule: r\n    path: a\n    hash: h\n')).toThrow()
    expect(parseSemgrepReviews('')).toEqual({})
  })
})
