import { describe, expect, it } from 'vitest'
import { buildIndex, propSummary, takesNothing, usageSnippet, type Manifest, type ManifestItem } from '../src/build'
import { normalizeTitle } from '../src/groups'
import { expandQuery } from '../src/lexicon'
import { namedSlots, plan, slotSplit, slotsFor, wantsRouter } from '../src/plan'
import { Finder } from '../src/search'

const item = (over: Partial<ManifestItem>): ManifestItem => ({
  id: 'lib/x',
  name: 'x',
  title: 'X',
  description: '',
  library: 'lib',
  categories: ['button'],
  tags: [],
  runtime: 'react',
  exportName: 'X',
  files: ['x.tsx'],
  demo: null,
  dependencies: [],
  registryDependencies: [],
  props: {},
  source: { license: 'MIT', licenseKind: 'permissive' },
  status: 'ok',
  dir: 'items/lib/x',
  ...over,
})
const manifest = (items: ManifestItem[]): Manifest => ({ libraries: [{ library: 'lib', title: 'Lib UI', license: 'MIT', licenseKind: 'permissive' }], items })

describe('índice', () => {
  it('resume props y arma el uso sin código', () => {
    expect(propSummary('v', { type: 'select', options: ['a', 'b'] })).toBe('v:a|b')
    const u = usageSnippet(item({ props: { title: { type: 'text' }, children: { type: 'slot' } }, defaultProps: { title: 'Hola' } }))
    expect(u).toBe('import { X } from "@/components/lib/x/x"\n<X title="Hola">…</X>')
    expect(usageSnippet(item({ exportName: 'default', name: 'my-card' }))).toContain('import MyCard from')
  })
  it('descarta las rotas, cuenta líneas y calcula calidad', () => {
    const idx = buildIndex(manifest([item({}), item({ id: 'lib/y', name: 'y', status: 'broken' })]), () => 'a\nb\nc')
    expect(idx.pieces.map((p) => p.id)).toEqual(['lib/x'])
    expect(idx.pieces[0]!.loc).toBe(3)
    expect(idx.pieces[0]!.quality).toBeGreaterThan(50)
  })
  it('agrupa casi-iguales: sin librería, números ni paréntesis', () => {
    expect(normalizeTitle('Hero 38', 'Watermelon UI')).toBe('hero')
    expect(normalizeTitle('Hero 9 (Dusk)')).toBe('hero')
    expect(normalizeTitle('8-bit Accordion')).toBe('accordion')
    const idx = buildIndex(manifest([item({ id: 'lib/a', title: 'Hero 1', categories: ['hero'] }), item({ id: 'lib/b', title: 'Hero 2', categories: ['hero'] })]), () => '')
    expect(idx.groups[0]!.pieces).toHaveLength(2)
  })
})

describe('léxico y plan', () => {
  it('sinónimos es→en con plurales', () => {
    expect(expandQuery('selector de fechas')).toContain('date picker')
    expect(expandQuery('precios')).toContain('pricing')
  })
  it('detecta planos y piezas sueltas con palabras completas', () => {
    const ids = slotsFor('landing con precios y un kanban').map((s) => s.slot.id)
    expect(ids).toContain('hero')
    expect(ids).toContain('kanban')
    expect(ids).not.toContain('mobile-screen') // «precios» no es «ios»
    expect(slotsFor('una tienda e-commerce').some((s) => s.blueprint === 'ecommerce')).toBe(true)
  })
  it('«en la página de inicio» es un lugar, no un pedido de landing', () => {
    const ids = slotsFor('En la página de inicio agrega un selector de rango de fechas con un calendario').map((s) => s.slot.id)
    expect(ids).toEqual(['datepicker'])
    expect(slotsFor('agrega un gráfico al dashboard').some((s) => s.blueprint)).toBe(false)
    expect(slotsFor('quiero una página de inicio con precios').some((s) => s.blueprint === 'landing')).toBe(true)
  })
  it('de un plano entran solo las ranuras que el pedido nombra y las imprescindibles', () => {
    const finly = `- En "/" una landing con: barra de navegación, portada (hero) con llamado a la acción, sección de características (al menos 3), testimonios, precios con 3 planes (Básico, Pro y Empresa), preguntas frecuentes y pie de página.
- En "/dashboard" un panel con barra lateral, 4 tarjetas de métricas (ingresos, gastos, clientes y margen), un gráfico de ingresos mensuales y una tabla de clientes con al menos 8 filas.`
    const s = slotSplit(finly)
    expect(s.wanted.map((w) => w.slot.id)).toEqual(['navbar', 'hero', 'features', 'testimonials', 'pricing', 'faq', 'footer', 'sidebar', 'kpis', 'chart', 'table'])
    // no pedidas: se sugieren, no se buscan
    expect(s.optional.map((o) => o.id)).toEqual(['logos', 'cta', 'activity', 'user-menu'])
    expect(slotsFor('una landing para mi cafetería').map((w) => w.slot.id)).toEqual(['navbar', 'hero', 'footer'])
    expect(slotsFor('una tienda con carrito').map((w) => w.slot.id)).toEqual(['product-grid', 'product-detail', 'cart'])
  })
  it('«tabla comparativa» es parte de la sección de precios, no una tabla de datos', () => {
    const req = 'Agrega la página /precios: 3 planes con precio y botón, un selector mensual/anual y una tabla comparativa de funciones debajo.'
    expect(slotsFor(req).map((w) => w.slot.id)).toEqual(['pricing'])
    expect(slotsFor('un panel con una tabla de pedidos y una tabla comparativa').map((w) => w.slot.id)).toContain('table')
  })
  it('lo que va tras «con» después de otra ranura es un detalle de ella, no una ranura', () => {
    expect(namedSlots('landing con hero con llamado a la acción').has('cta')).toBe(false)
    expect(namedSlots('landing con hero con llamado a la acción y precios').has('pricing')).toBe(true)
    expect(namedSlots('landing con llamado a la acción').has('cta')).toBe(true)
  })
})

describe('find', () => {
  const idx = buildIndex(
    manifest([
      item({ id: 'lib/pricing-1', title: 'Pricing 1', categories: ['pricing'], dependencies: ['motion'] }),
      item({ id: 'lib/pricing-2', title: 'Pricing 2', categories: ['pricing'] }),
      item({ id: 'lib/btn', title: 'Button', categories: ['button'], source: { license: 'x', licenseKind: 'restricted' } }),
      item({ id: 'lib/rn', title: 'Pricing RN', categories: ['pricing'], runtime: 'react-native' }),
    ]),
    () => 'x',
  )
  const f = new Finder(idx)
  it('una pieza por grupo, con variantes; castiga dependencias que faltan', () => {
    const hits = f.find('precios', { runtime: 'web' })
    expect(hits).toHaveLength(1)
    expect(hits[0]!.piece.id).toBe('lib/pricing-2')
    expect(hits[0]!.variants).toBe(1)
  })
  it('excluye restringidas y runtimes que no calzan', () => {
    expect(f.find('button')).toHaveLength(0)
    expect(f.find('pricing', { runtime: 'react-native' }).map((h) => h.piece.id)).toEqual(['lib/rn'])
  })
})

describe('contenido fijo y router', () => {
  it('detecta componentes que no reciben nada', () => {
    expect(takesNothing('export function A() { return null }', 'A')).toBe(true)
    expect(takesNothing('export function A({ title }: P) {}', 'A')).toBe(false)
    expect(takesNothing('export function Otro() {}\nexport default function A(props: P) {}', 'default')).toBe(false)
    expect(takesNothing('export default function A() {}', 'default')).toBe(true)
    expect(takesNothing('export const A = () => null', 'A')).toBe(true)
    expect(takesNothing('export const A: FC<AProps> = () => null', 'A')).toBeNull()
    expect(takesNothing('const x = 1', 'A')).toBeNull()
  })
  it('las props que el componente no recibe no se ofrecen', () => {
    const idx = buildIndex(manifest([item({ props: { children: { type: 'slot' } } })]), () => 'export function X() { return null }')
    expect(idx.pieces[0]).toMatchObject({ fixed: true, props: [] })
    expect(idx.pieces[0]!.usage).toContain('<X />')
  })
  it('pide router con rutas, «páginas» o varias pantallas', () => {
    expect(wantsRouter('blog con el artículo en /articulo/:slug')).toBe(true)
    expect(wantsRouter('una tienda con varias páginas')).toBe(true)
    expect(wantsRouter('landing con precios', ['landing'])).toBe(false)
    expect(wantsRouter('landing y login', ['landing', 'auth'])).toBe(true)
  })
  it('una pieza no llena dos ranuras, y en ranuras de contenido se prefiere la que lo recibe', () => {
    const items = [
      item({ id: 'lib/card', name: 'card', title: 'Blog card', categories: ['card'], props: { title: { type: 'text' } } }),
      item({ id: 'lib/prose', name: 'prose', title: 'Blog article prose typography', categories: ['card'], props: { children: { type: 'slot' } } }),
      item({ id: 'lib/article', name: 'article', title: 'Article typography', categories: ['card'], props: { title: { type: 'text' } } }),
    ]
    const src: Record<string, string> = { 'items/lib/prose/x.tsx': 'export function X() {}', 'items/lib/card/x.tsx': 'export function X({ title }) {}', 'items/lib/article/x.tsx': 'export function X({ title }) {}' }
    const f = new Finder(buildIndex(manifest(items.map((i) => ({ ...i, dir: `items/${i.id}` }))), (p) => src[p] ?? null))
    const pl = plan('un blog', f, null)
    const ids = pl.slots.map((s) => s.pick?.piece.id).filter(Boolean)
    expect(new Set(ids).size).toBe(ids.length)
    expect(pl.slots.find((s) => s.slot.id === 'article')?.pick?.piece.id).not.toBe('lib/prose')
  })
})
