import { describe, expect, it } from 'vitest'
import { BOOK_HEAD_GATE, bookHeadHtml, headItems } from './book-head'
import { relevanceCompare } from '../components/book/order'
import { index } from './registry-index'

const mk = (title: string, status: string, hasDemo = false, hasProps = false) => ({ library: 'l', name: title.toLowerCase(), title, status, categories: ['button'], hasDemo, hasProps })

describe('primeras tarjetas estáticas de /book', () => {
  it('mismo orden que la grilla: relevancia y sin rotos', () => {
    const idx = { libraries: [{ library: 'l', title: 'Lib' }], items: [mk('Beta', 'ok'), mk('Roto', 'broken', true, true), mk('Alfa', 'untested', true, true), mk('Gama', 'ok', true)] }
    expect(headItems(idx, 3).map((i) => i.title)).toEqual(['Gama', 'Beta', 'Alfa'])
  })
  it('coincide con el índice real', () => {
    const real = index.items.filter((i) => i.status !== 'broken' && !i.remote).sort(relevanceCompare).slice(0, 8).map((i) => i.id)
    expect(headItems(index, 8).map((i) => `${i.library}/${i.name}`)).toEqual(real)
  })
  it('escapa texto, usa la base y la miniatura solo de los ok', () => {
    const idx = { libraries: [{ library: 'l', title: 'L<i>b' }], items: [mk('A "<b>"', 'ok'), mk('Sin', 'untested')] }
    const html = bookHeadHtml(idx, { base: '/puzel/' })
    expect(html).toContain('A &quot;&lt;b&gt;&quot;')
    expect(html).toContain('L&lt;i&gt;b · Botones')
    expect(html).toContain('src="/puzel/thumbs/l/a &quot;&lt;b&gt;&quot;.webp"')
    expect(html.match(/thumbs\//g)).toHaveLength(1)
    expect(html).toContain('id="puzel-book-head"')
    expect(html).toContain(' hidden>')
    expect(html).toContain('fixed inset-0 z-50')
    expect(html.match(/<div/g)?.length).toBe(html.match(/<\/div>/g)?.length)
  })
  it('el script de compuerta es JS válido', () => {
    expect(() => new Function(BOOK_HEAD_GATE)).not.toThrow()
  })
})
