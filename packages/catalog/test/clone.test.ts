import { describe, expect, it } from 'vitest'
import { cloneAt, effectiveFreeBytes, hostDiskPath, resolveTarget, toId, type CatalogLookup, type CloneTarget, type GitFn } from '../src/clone'
import type { AppEntry } from '../src/schema'

const SHA = 'b'.repeat(40)
const OTHER = 'c'.repeat(40)

function lookup(top: { id: string; repo: string; sha: string | null }[], entries: Record<string, Partial<AppEntry>> = {}): CatalogLookup {
  return {
    readTop: () => ({ pinnedAt: null, apps: top }),
    readEntry: (id) => (entries[id] ? ({ ...entries[id] } as AppEntry) : null),
  }
}

describe('resolveTarget', () => {
  it('normaliza ids', () => {
    expect(toId('Acme/App')).toBe('acme__app')
    expect(toId('acme__app')).toBe('acme__app')
  })
  it('usa el SHA fijado en top.yml', () => {
    const t = resolveTarget('acme/app', lookup([{ id: 'acme__app', repo: 'acme/app', sha: SHA }]))
    expect(t).toEqual({ id: 'acme__app', repo: 'acme/app', url: 'https://github.com/acme/app.git', sha: SHA, pinned: true })
  })
  it('si no es top usa el headSha del YAML', () => {
    const t = resolveTarget('x__y', lookup([], { x__y: { repo: 'x/y', metrics: { headSha: OTHER } as AppEntry['metrics'] } }))
    expect(t.sha).toBe(OTHER)
    expect(t.pinned).toBe(false)
  })
  it('errores claros', () => {
    expect(() => resolveTarget('no/existe', lookup([]))).toThrow(/no está en el catálogo/)
    expect(() => resolveTarget('a__b', lookup([{ id: 'a__b', repo: 'a/b', sha: null }]))).toThrow(/SHA fijado/)
    expect(() => resolveTarget('a__b', lookup([{ id: 'a__b', repo: 'a/b', sha: 'abc123' }]))).toThrow(/SHA inválido/)
    expect(() => resolveTarget('a__b', lookup([{ id: 'a__b', repo: '../etc', sha: SHA }]))).toThrow(/repo inválido/)
  })
})

describe('cloneAt (git simulado)', () => {
  const t: CloneTarget = { id: 'acme__app', repo: 'acme/app', url: 'https://github.com/acme/app.git', sha: SHA, pinned: true }

  function deps(opts: { hasGit?: boolean; head?: string; free?: number | null } = {}) {
    const calls: string[][] = []
    let head = opts.head ?? ''
    const git: GitFn = (_cwd, args) => {
      calls.push(args)
      if (args[0] === 'rev-parse') return head
      if (args.includes('checkout')) head = SHA
      return ''
    }
    return { calls, deps: { git, exists: () => !!opts.hasGit, mkdir: () => {}, vendorDir: '/v', freeBytes: () => (opts.free === undefined ? 10 * 1024 ** 3 : opts.free) } }
  }

  it('clon superficial en el SHA exacto, sin hooks', () => {
    const d = deps()
    const dir = cloneAt(t, { log: () => {}, deps: d.deps })
    expect(dir).toBe('/v/acme__app')
    const flat = d.calls.map((c) => c.join(' '))
    expect(flat).toContain('init -q')
    expect(flat).toContain(`fetch -q --depth 1 --no-tags origin ${SHA}`)
    expect(flat.some((c) => c.includes('core.hooksPath=/dev/null') && c.includes('checkout'))).toBe(true)
  })
  it('idempotente si ya está en el SHA', () => {
    const d = deps({ hasGit: true, head: SHA })
    cloneAt(t, { log: () => {}, deps: d.deps })
    expect(d.calls).toEqual([['rev-parse', 'HEAD']])
  })
  it('se niega a clonar con poco disco', () => {
    const d = deps({ free: 1024 ** 3 })
    expect(() => cloneAt(t, { log: () => {}, deps: d.deps })).toThrow(/disco casi lleno/)
    expect(d.calls.some((c) => c[0] === 'fetch')).toBe(false)
  })
  it('falla si el HEAD no coincide', () => {
    const calls: string[][] = []
    const git: GitFn = (_c, args) => (calls.push(args), args[0] === 'rev-parse' ? OTHER : '')
    expect(() => cloneAt(t, { log: () => {}, deps: { git, exists: () => false, mkdir: () => {}, vendorDir: '/v', freeBytes: () => null } })).toThrow(/SHA inesperado/)
  })
  it('rechaza SHA no completo', () => {
    expect(() => cloneAt({ ...t, sha: 'abc' }, { log: () => {} })).toThrow(/SHA inválido/)
  })
})

describe('disco efectivo (WSL: C: manda)', () => {
  it('toma el mínimo entre el disco del clon y el del anfitrión', () => {
    const m = (p: string) => (p === '/mnt/c' ? 5 : 700)
    expect(effectiveFreeBytes('/home/x', '/mnt/c', m)).toBe(5)
    expect(effectiveFreeBytes('/home/x', null, m)).toBe(700)
    expect(effectiveFreeBytes('/home/x', '/mnt/c', () => null)).toBeNull()
  })
  it('PUZEL_HOST_DISK fija o desactiva el disco del anfitrión', () => {
    expect(hostDiskPath({ PUZEL_HOST_DISK: '/mnt/d' }, () => false)).toBe('/mnt/d')
    expect(hostDiskPath({ PUZEL_HOST_DISK: '' }, () => true)).toBeNull()
    expect(hostDiskPath({ TGH_HOST_DISK: '/mnt/e' }, () => true)).toBe('/mnt/e')
    expect(hostDiskPath({}, (p) => p === '/mnt/c')).toBe('/mnt/c')
    expect(hostDiskPath({}, () => false)).toBeNull()
  })
})
