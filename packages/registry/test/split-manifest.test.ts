import { describe, expect, it } from 'vitest'
import { INDEX_DESCRIPTION_MAX, splitManifest, toIndexEntry, type Manifest, type ManifestEntry } from '../src/schema'

const entry = (library: string, name: string, extra: Partial<ManifestEntry> = {}): ManifestEntry =>
  ({
    id: `${library}/${name}`,
    dir: `items/${library}/${name}`,
    library,
    name,
    title: name,
    description: 'Un botón',
    categories: ['button'],
    tags: ['cta'],
    platforms: ['web'],
    runtime: 'react',
    status: 'ok',
    files: [`${name}.tsx`],
    exportName: 'X',
    props: {},
    defaultProps: {},
    dependencies: [],
    registryDependencies: [],
    preview: { height: 300, layout: 'centered', theme: 'both' },
    source: { url: 'https://x.dev', repo: 'https://github.com/x/y', license: 'MIT', licenseKind: 'permissive', author: 'X' },
    ...extra,
  }) as unknown as ManifestEntry

describe('toIndexEntry', () => {
  it('solo lleva los campos del índice', () => {
    const e = toIndexEntry(entry('magicui', 'shiny', { demo: 'demo.tsx', props: { text: { type: 'text', default: 'Hola' } } } as Partial<ManifestEntry>))
    expect(Object.keys(e).sort()).toEqual(
      ['addedAt', 'categories', 'description', 'hasDemo', 'hasProps', 'id', 'library', 'name', 'platforms', 'runtime', 'source', 'status', 'tags', 'title'].sort(),
    )
    expect(e.source).toEqual({ license: 'MIT', licenseKind: 'permissive', url: 'https://x.dev' })
    expect(e.hasDemo).toBe(true)
    expect(e.hasProps).toBe(true)
    expect(e).not.toHaveProperty('files')
  })

  it('recorta descripciones largas', () => {
    const e = toIndexEntry(entry('a', 'b', { description: 'x'.repeat(500) }))
    expect(e.description.length).toBe(INDEX_DESCRIPTION_MAX)
    expect(e.description.endsWith('…')).toBe(true)
  })
})

describe('splitManifest', () => {
  it('reparte todas las entradas por librería sin perder ninguna', () => {
    const m: Manifest = { generatedAt: 'x', libraries: [], items: [entry('a', '1'), entry('b', '2'), entry('a', '3')] }
    const { index, byLibrary } = splitManifest(m)
    expect(index.items.map((i) => i.id)).toEqual(['a/1', 'b/2', 'a/3'])
    expect([...byLibrary.keys()]).toEqual(['a', 'b'])
    expect([...byLibrary.values()].flat()).toHaveLength(m.items.length)
    expect(byLibrary.get('a')![1]).toBe(m.items[2])
  })
})
