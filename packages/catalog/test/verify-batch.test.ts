import { describe, expect, it, vi } from 'vitest'
import type { CloneTarget } from '../src/clone'
import type { VerifyResult } from '../src/schema'
import { runVerifyBatch, type BatchDeps } from '../src/verify-batch'

const GB = 1024 ** 3
const target = (id: string): CloneTarget => ({ id, repo: id.replace('__', '/'), url: `https://github.com/${id}.git`, sha: 'a'.repeat(40), pinned: false })
const result = { tier: 'T1' } as unknown as VerifyResult

function deps(o: Partial<BatchDeps> = {}) {
  const d: BatchDeps = {
    resolve: vi.fn(target),
    verify: vi.fn(() => result),
    persist: vi.fn(),
    removeClone: vi.fn(),
    freeBytes: vi.fn(() => 50 * GB),
    repoSizeKb: vi.fn(async () => 10_000),
    log: () => {},
    ...o,
  }
  return d
}

describe('runVerifyBatch', () => {
  it('verifica, guarda y borra el clon de cada app', async () => {
    const d = deps()
    const s = await runVerifyBatch(['a__x', 'b__y'], { minFreeBytes: 6 * GB }, d)
    expect(s.stoppedForDisk).toBe(false)
    expect(s.outcomes.map((o) => o.kind)).toEqual(['verified', 'verified'])
    expect(d.persist).toHaveBeenCalledTimes(2)
    expect(vi.mocked(d.removeClone).mock.calls.map(([t]) => t.id)).toEqual(['a__x', 'b__y'])
  })

  it('--keep conserva los clones', async () => {
    const d = deps()
    await runVerifyBatch(['a__x'], { minFreeBytes: GB, keep: true }, d)
    expect(d.removeClone).not.toHaveBeenCalled()
  })

  it('mide el disco antes de cada app y se detiene limpio a mitad de tanda', async () => {
    const free = [20 * GB, 3 * GB]
    const d = deps({ freeBytes: vi.fn(() => free.shift() ?? 0) })
    const s = await runVerifyBatch(['a__x', 'b__y', 'c__z'], { minFreeBytes: 6 * GB }, d)
    expect(s.stoppedForDisk).toBe(true)
    expect(s.outcomes.map((o) => o.id)).toEqual(['a__x'])
    expect(d.verify).toHaveBeenCalledTimes(1)
  })

  it('salta repos más grandes que --max-size-mb sin clonarlos', async () => {
    const d = deps({ repoSizeKb: vi.fn(async (t: CloneTarget) => (t.id === 'big__repo' ? 900 * 1024 : 50 * 1024)) })
    const s = await runVerifyBatch(['big__repo', 'a__x'], { minFreeBytes: GB, maxSizeMb: 300 }, d)
    expect(s.outcomes[0]).toMatchObject({ id: 'big__repo', kind: 'skipped' })
    expect(s.outcomes[1]).toMatchObject({ id: 'a__x', kind: 'verified' })
    expect(vi.mocked(d.verify).mock.calls.map(([t]) => t.id)).toEqual(['a__x'])
  })

  it('tamaño desconocido no salta el repo', async () => {
    const d = deps({ repoSizeKb: vi.fn(async () => null) })
    const s = await runVerifyBatch(['a__x'], { minFreeBytes: GB, maxSizeMb: 1 }, d)
    expect(s.outcomes[0]?.kind).toBe('verified')
  })

  it('un error borra el clon y sigue; "disco casi lleno" detiene la tanda', async () => {
    const verify = vi
      .fn<BatchDeps['verify']>()
      .mockImplementationOnce(() => {
        throw new Error('no compila el lockfile')
      })
      .mockImplementationOnce(() => {
        throw new Error('disco casi lleno: 1.00 GiB libres')
      })
    const d = deps({ verify })
    const s = await runVerifyBatch(['a__x', 'b__y', 'c__z'], { minFreeBytes: GB }, d)
    expect(s.outcomes.map((o) => o.kind)).toEqual(['error', 'error'])
    expect(s.stoppedForDisk).toBe(true)
    expect(d.removeClone).toHaveBeenCalledTimes(2)
    expect(d.persist).not.toHaveBeenCalled()
  })

  it('un id que no resuelve se reporta y la tanda sigue', async () => {
    const d = deps({
      resolve: vi.fn((id: string) => {
        if (id === 'nope') throw new Error('«nope» no está en el catálogo')
        return target(id)
      }),
    })
    const s = await runVerifyBatch(['nope', 'a__x'], { minFreeBytes: GB }, d)
    expect(s.outcomes.map((o) => o.kind)).toEqual(['error', 'verified'])
  })

  it('limit cuenta solo las apps intentadas: los saltos por tamaño no consumen cupo', async () => {
    const d = deps({ repoSizeKb: vi.fn(async (t: CloneTarget) => (t.id === 'big__repo' ? 900 * 1024 : 1024)) })
    const s = await runVerifyBatch(['big__repo', 'a__x', 'b__y', 'c__z'], { minFreeBytes: GB, maxSizeMb: 300, limit: 2 }, d)
    expect(s.outcomes.map((o) => `${o.id}:${o.kind}`)).toEqual(['big__repo:skipped', 'a__x:verified', 'b__y:verified'])
    expect(d.verify).toHaveBeenCalledTimes(2)
  })

})
