import { describe, expect, it } from 'vitest'
import { EXAMPLE_SOURCES, exampleRows, parseSelfhostedYaml, splitDates, splitStars, stackFromName } from '../src/discover-utils'
import { extractRepoLinks } from '../src/markdown'

describe('segmentación de búsquedas', () => {
  it('parte estrellas en escala log sin solapar', () => {
    expect(splitStars(50, 1_000_000)).toEqual([
      [50, 7071],
      [7072, 1_000_000],
    ])
    expect(splitStars(50, 51)).toEqual([
      [50, 50],
      [51, 51],
    ])
    expect(splitStars(50, 50)).toBeNull()
  })
  it('parte fechas en mitades contiguas', () => {
    expect(splitDates('2020-01-01', '2020-01-11')).toEqual([
      ['2020-01-01', '2020-01-06'],
      ['2020-01-07', '2020-01-11'],
    ])
    expect(splitDates('2020-01-01', '2020-01-02')).toEqual([
      ['2020-01-01', '2020-01-01'],
      ['2020-01-02', '2020-01-02'],
    ])
    expect(splitDates('2020-01-01', '2020-01-01')).toBeNull()
  })
})

describe('awesome-selfhosted-data', () => {
  it('extrae owner/repo y tags', () => {
    expect(parseSelfhostedYaml('name: X\nsource_code_url: https://github.com/foo/bar\ntags:\n  - Wikis\n')).toEqual({ repo: 'foo/bar', tags: ['Wikis'] })
  })
  it('ignora archivados, no-GitHub y YAML roto', () => {
    expect(parseSelfhostedYaml('source_code_url: https://github.com/foo/bar\narchived: true')).toBeNull()
    expect(parseSelfhostedYaml('source_code_url: https://gitlab.com/foo/bar')).toBeNull()
    expect(parseSelfhostedYaml(': : :\n  - [')).toBeNull()
  })
})

describe('listas markdown', () => {
  it('filtra por sección', () => {
    const md = '# Lista\n## Apps\n- [a](https://github.com/a/app)\n## Contributing\n- [b](https://github.com/b/guide)\n'
    expect(extractRepoLinks(md, undefined, /contribut/i)).toEqual(['a/app'])
    expect(extractRepoLinks(md, /^apps$/i)).toEqual(['a/app'])
  })
})

describe('ejemplos oficiales', () => {
  it('arma filas con id estable y descarta carpetas internas', () => {
    const next = EXAMPLE_SOURCES.find((s) => s.repo === 'vercel/next.js')!
    const rows = exampleRows(next, [{ path: 'examples/with-tailwindcss' }, { path: 'examples/.github' }, { path: 'examples/with-prisma' }], '2026-11-14T00:00:00Z')
    expect(rows.map((r) => r.id)).toEqual(['vercel__next.js--examples-with-prisma', 'vercel__next.js--examples-with-tailwindcss'])
    expect(rows[1]).toMatchObject({ n: 'with-tailwindcss', l: 'MIT', at: '2026-11-14', u: 'https://github.com/vercel/next.js/tree/canary/examples/with-tailwindcss' })
    expect(rows[1]!.s).toEqual(expect.arrayContaining(['nextjs', 'tailwind']))
  })
  it('supabase usa categoría/ejemplo y omite _internal', () => {
    const sb = EXAMPLE_SOURCES.find((s) => s.repo === 'supabase/supabase')!
    const rows = exampleRows(sb, [{ path: 'examples/_internal/fixtures' }, { path: 'examples/auth/expo-social-auth' }], '2026-11-14T00:00:00Z')
    expect(rows).toHaveLength(1)
    expect(rows[0]!.s).toEqual(expect.arrayContaining(['supabase', 'expo', 'auth']))
  })
  it('stack por nombre', () => expect(stackFromName('with-mongodb-mongoose', 'vercel/next.js')).toEqual(['nextjs', 'mongodb']))
})
