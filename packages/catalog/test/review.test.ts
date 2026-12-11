import { describe, expect, it } from 'vitest'

import { reviewReport } from '../src/review'
import type { VerifyResult } from '../src/schema'

const v = {
  sha: 'a'.repeat(40),
  scans: {
    osv: { ran: true, vulns: 1, criticals: [{ id: 'GHSA-1', pkg: 'p', version: '1.0.0', source: 'pnpm-lock.yaml', status: 'pendiente' }] },
    gitleaks: { ran: true, leaks: 0 },
    semgrep: {
      ran: true,
      findings: 1,
      errors: [
        { rule: 'r.exec', path: 'src/a.ts', line: 3, hash: 'h1', reviewed: false, status: 'pendiente' },
        { rule: 'r.exec', path: 'src/b.ts', line: 1, hash: 'h2', reviewed: true, status: 'falso-positivo' },
      ],
    },
  },
} as unknown as VerifyResult

describe('apps:review', () => {
  it('muestra solo lo pendiente, con el código alrededor, y borradores sin motivo', () => {
    const r = reviewReport('a__b', v, (p) => (p === 'src/a.ts' ? 'uno\ndos\nexec(cmd)\ncuatro' : null), 1)
    expect(r.pending).toBe(2)
    expect(r.text).toContain('> ')
    expect(r.text).toContain('exec(cmd)')
    expect(r.text).not.toContain('src/b.ts')
    expect(r.text).toContain('GHSA-1 · p@1.0.0')
    expect(r.sgDraft).toContain('reason: TODO')
    expect(r.osvDraft).toContain('GHSA-1')
  })
})
