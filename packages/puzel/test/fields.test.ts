import { describe, expect, it } from 'vitest'
import { buildIndex, type Manifest, type ManifestItem } from '../src/build'
import { formatPlan } from '../src/format'
import { BLUEPRINTS } from '../src/lexicon'
import { fitOf, neededFields, pieceFields, plan } from '../src/plan'
import { Finder } from '../src/search'

const slot = (id: string) => BLUEPRINTS.flatMap((b) => b.slots).find((s) => s.id === id)!
const item = (id: string, title: string, props: Record<string, { type: string }>, over: Partial<ManifestItem> = {}): ManifestItem => ({
  id: `lib/${id}`, name: id, title, description: '', library: 'lib', categories: ['card'], tags: [], runtime: 'react', exportName: 'X',
  files: ['x.tsx'], demo: null, dependencies: [], registryDependencies: [], props, source: { license: 'MIT', licenseKind: 'permissive' },
  status: 'ok', dir: `items/lib/${id}`, ...over,
})
const finder = (items: ManifestItem[]) => {
  const m: Manifest = { libraries: [{ library: 'lib', title: 'Lib', license: 'MIT', licenseKind: 'permissive' }], items }
  return new Finder(buildIndex(m, () => 'export function X({ a }) {}'))
}
const BLOG = 'Blog con grilla de tarjetas de artículo (imagen, título, extracto, autor, fecha, etiquetas) y newsletter (email + botón).'

describe('campos que pide el texto', () => {
  it('saca los campos nombrados que la ranura puede recibir', () => {
    expect(neededFields(BLOG, slot('post-list'))).toEqual(['title', 'description', 'image', 'author', 'date', 'tags'])
    // los campos se leen de todo el pedido: el «extracto» de las tarjetas también se le pide al newsletter (lo recibe igual)
    expect(neededFields(BLOG, slot('newsletter'))).toEqual(['title', 'description', 'buttonText'])
    expect(neededFields('un blog', slot('post-list'))).toEqual([])
    // la palabra de la propia ranura no cuenta: «precios» pide la sección
    expect(neededFields('landing con precios', slot('pricing'))).toEqual([])
  })
  it('lee los campos desde los nombres de las props', () => {
    expect([...pieceFields({ props: ['title:text', 'coverImage:text', 'publishedAt:text', 'children:slot'] })].sort()).toEqual(['body', 'date', 'image', 'title'])
    expect(fitOf({ props: ['title:text', 'description:text'] }, ['title', 'image', 'author', 'date'])).toEqual({
      needed: ['title', 'image', 'author', 'date'], covered: ['title'], missing: ['image', 'author', 'date'],
    })
  })
  it('elige la tarjeta que recibe los campos aunque otra se llame más parecido', () => {
    const f = finder([
      item('blog-post-card', 'Blog post card list', { title: { type: 'text' }, description: { type: 'text' } }),
      item('rich', 'Card', { title: { type: 'text' }, excerpt: { type: 'text' }, image: { type: 'text' }, date: { type: 'text' }, author: { type: 'text' } }, { tags: ['blog', 'post'] }),
    ])
    const s = plan(BLOG, f, null).slots.find((x) => x.slot.id === 'post-list')!
    expect(s.pick?.piece.id).toBe('lib/rich')
    expect(s.fit?.missing).toEqual(['tags'])
  })
  it('si ninguna recibe la mitad, la ranura queda sin pieza y lo dice', () => {
    const f = finder([item('blog-post-card', 'Blog post card list', { title: { type: 'text' }, description: { type: 'text' } })])
    const pl = plan(BLOG, f, null)
    const s = pl.slots.find((x) => x.slot.id === 'post-list')!
    expect(s.pick).toBeNull()
    expect(s.fit?.none).toBe(true)
    expect(formatPlan(BLOG, pl, [])).toContain('sin pieza → escríbela tú (ninguna pieza recibe imagen, autor, fecha, etiquetas)')
  })
  it('sin campos nombrados la elección no cambia', () => {
    const f = finder([item('blog-post-card', 'Blog post card list', { title: { type: 'text' } })])
    expect(plan('un blog', f, null).slots.find((x) => x.slot.id === 'post-list')?.pick?.piece.id).toBe('lib/blog-post-card')
  })
  it('un pedido web no recibe piezas de React Native', () => {
    const f = finder([
      item('rn-card', 'Blog post card list', { title: { type: 'text' } }, { runtime: 'react-native' }),
      item('web-card', 'Blog card', { title: { type: 'text' } }),
    ])
    expect(plan('un blog', f, null).slots.find((x) => x.slot.id === 'post-list')?.pick?.piece.id).toBe('lib/web-card')
  })
})

describe('nombres de props', () => {
  it('readTime no cuenta como fecha', () => {
    expect([...pieceFields({ props: ['readTime:text'] })]).toEqual(['readTime'])
    expect([...pieceFields({ props: ['time:text'] })]).toEqual(['date'])
  })
})

describe('listas y nombres por ranura', () => {
  it('lee las listas que el componente recibe', async () => {
    const { listProps } = await import('../src/build')
    const src = `const defaultBlogPosts = [\n  { title: "a", excerpt: "b, c", image: { src: "x" }, "date": "d" },\n  { title: "e" },\n]\nexport function B({ blogPosts = defaultBlogPosts }: { blogPosts?: X } = {}) {}`
    expect(listProps(src)).toEqual([{ name: 'blogPosts', keys: ['title', 'excerpt', 'image', 'date'] }])
    expect(listProps('export function B({ x = defaultY }) {}')).toEqual([])
  })
  it('las claves de una lista cuentan como campos', () => {
    expect([...pieceFields({ props: ['blogPosts:list(title|excerpt|date|category|image)'] })].sort()).toEqual(['date', 'description', 'image', 'tags', 'title'])
  })
  it('en testimonios «text» es la cita y «name» el autor; fuera de ahí no', () => {
    const piece = { props: ['testimonials:list(text|name|title|image)'] }
    expect([...pieceFields(piece, 'testimonials')]).toEqual(expect.arrayContaining(['quote', 'author', 'role', 'avatar']))
    expect(pieceFields(piece).has('quote')).toBe(false)
  })
})

describe('solo enteras cuando hay suficientes, rotando por proyecto', () => {
  const fp = (dir: string) => ({ dir, exists: false, framework: 'none', runtime: null, react: false, typescript: false, tailwind: null, shadcn: false, alias: null, srcDir: 'src', deps: [], routes: [], components: [], installed: [], notes: [] }) as const
  const many = (n: number, full: boolean) =>
    Array.from({ length: n }, (_, i) =>
      item(`${full ? 'full' : 'half'}-${i}`, `Testimonials ${full ? 'pro' : 'lite'} ${i}`, full ? { text: { type: 'text' }, name: { type: 'text' }, title: { type: 'text' }, image: { type: 'text' } } : { text: { type: 'text' }, name: { type: 'text' } }, { categories: ['testimonial'] }),
    )
  const REQ = 'landing con testimonios con la cita, el autor, su cargo y su avatar'
  const pickIn = (f: Finder, dir: string) => plan(REQ, f, fp(dir) as never).slots.find((s) => s.slot.id === 'testimonials')!

  it('con 10+ enteras elige solo enteras y lo dice; mismo proyecto, misma pieza; proyectos distintos varían', () => {
    const f = finder([...many(12, true), ...many(5, false)])
    const a = pickIn(f, '/p/a')
    expect(a.full).toBe(12)
    expect(a.pick?.piece.id).toMatch(/^lib\/full-/)
    expect(pickIn(f, '/p/a').pick?.piece.id).toBe(a.pick?.piece.id)
    const picks = new Set(['/p/a', '/p/b', '/p/c', '/p/d', '/p/e', '/p/f'].map((d) => pickIn(f, d).pick?.piece.id))
    expect(picks.size).toBeGreaterThan(1)
  })
  it('con pocas enteras sigue aceptando las que calzan a medias', () => {
    const s = pickIn(finder([...many(3, true), ...many(5, false)]), '/p/a')
    expect(s.full).toBeUndefined()
    expect(s.pick).not.toBeNull()
  })
})

describe('piezas que reciben los datos (tablas, gráficos)', () => {
  it('una lista o una prop de datos cuenta; solo título y periodo, no', async () => {
    const { receivesData } = await import('../src/plan')
    expect(receivesData({ props: ['chartData:list(month|desktop)'] })).toBe(true)
    expect(receivesData({ props: ['rows:text'] })).toBe(true)
    expect(receivesData({ props: ['title:text', 'description:text', 'period:text'] })).toBe(false)
  })
})
