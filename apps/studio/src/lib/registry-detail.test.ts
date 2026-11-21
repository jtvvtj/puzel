import { describe, expect, it } from 'vitest'
import { index, indexById } from './registry-index'
import { getItem, libraryNames, loadLibrary, loadSource, peekItem } from './registry-detail'

describe('registry: índice + detalle por librería', () => {
  it('hay un archivo de detalle por cada librería del índice', () => {
    expect(new Set(libraryNames)).toEqual(new Set(index.libraries.map((l) => l.library)))
  })

  it('getItem trae la entrada completa y la deja en caché', async () => {
    const id = 'shadcn/button'
    expect(indexById.get(id)?.title).toBeTruthy()
    const item = await getItem(id)
    expect(item?.id).toBe(id)
    expect(item?.files.length).toBeGreaterThan(0)
    expect(peekItem(id)).toBe(item)
    expect(await loadLibrary('shadcn')).toBe(await loadLibrary('shadcn'))
  })

  it('ids inexistentes devuelven null', async () => {
    expect(await getItem('shadcn/no-existe')).toBeNull()
    expect(await getItem('libreria-que-no-existe/x')).toBeNull()
  })

  it('el índice y el detalle cubren los mismos items', async () => {
    const all = (await Promise.all(libraryNames.map((l) => loadLibrary(l)))).reduce((n, m) => n + m.size, 0)
    expect(all).toBe(index.items.length)
  })

  it('loadSource lee el archivo desde los loaders de su librería', async () => {
    const item = (await getItem('shadcn/button'))!
    const src = await loadSource(item, item.files[0]!)
    expect(src).toContain('export')
    await expect(loadSource(item, 'no-existe.tsx')).rejects.toThrow(/Sin fuente/)
  })
})
