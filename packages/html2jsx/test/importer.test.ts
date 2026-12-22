import { mkdtempSync, readFileSync, rmSync, existsSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
// Esquema real del registry (solo en tests; @puzel/registry depende de este paquete, no al revés).
import { itemSchema } from '../../registry/src/schema'
import { buildHtmlItem, cssTargetsRoot, type HtmlItemInput } from '../src/index'
import { writeRegistryItem } from '../src/node'
import { hyperUiButton, hyperUiCard, uiverseButton, uiverseLoader } from './fixtures'

const source = {
  url: 'https://example.com/snippet',
  license: 'MIT',
  licenseKind: 'permissive' as const,
  author: 'alguien',
}

const base = (over: Partial<HtmlItemInput> = {}): HtmlItemInput => ({
  library: 'demo-lib',
  name: 'boton-brillo',
  title: 'Botón con brillo',
  categories: ['button'],
  html: uiverseButton.html,
  css: uiverseButton.css,
  source,
  addedAt: '2026-11-14',
  ...over,
})

describe('buildHtmlItem — Uiverse (CSS propio)', () => {
  const b = buildHtmlItem(base())

  it('runtime html-css, scope por defecto y styles.css aislado', () => {
    expect(b.item.runtime).toBe('html-css')
    expect(b.item.css).toBe('styles.css')
    const css = b.files['styles.css']!
    expect(css).toContain('.puzel-demo-lib-boton-brillo .btn')
    expect(css).toContain('@keyframes glow-puzel-demo-lib-boton-brillo')
    expect(css).toMatch(/animation: glow-puzel-demo-lib-boton-brillo 2s/)
    expect(css).not.toMatch(/(^|\n)body\s*\{/)
  })

  it('el componente envuelve con la clase de scope y caja propia si el CSS toca body', () => {
    const code = b.files['component.tsx']!
    expect(code).toContain('export function BotonBrillo(')
    expect(code).toContain('puzel-demo-lib-boton-brillo')
    expect(code).not.toContain('display: "contents"')
    expect(code).not.toContain('onclick')
    expect(code).not.toContain('onClick')
  })

  it('el texto principal pasa a prop editable `text`; className no se expone', () => {
    expect(b.item.props).toEqual({ text: { type: 'text', label: expect.any(String), default: 'Explorar' } })
    expect(b.props.map((p) => p.name)).toContain('className')
    expect(b.files['component.tsx']).toContain('{text}')
  })

  it('item.json cumple el esquema real del registry', () => {
    const parsed = itemSchema.safeParse(JSON.parse(b.files['item.json']!))
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
    expect(b.item.status).toBe('untested')
    expect(b.item.exportName).toBe('BotonBrillo')
    expect(b.item.files).toEqual(['component.tsx'])
    expect(b.dir).toBe('items/demo-lib/boton-brillo')
  })

  it('avisa de lo eliminado (handlers inline)', () => {
    expect(b.warnings.join(' ')).toMatch(/onclick/i)
  })
})

describe('buildHtmlItem — otros casos', () => {
  it(':root en el CSS → envoltorio con caja (block)', () => {
    const b = buildHtmlItem(base({ name: 'loader', html: uiverseLoader.html, css: uiverseLoader.css, categories: ['loader'] }))
    expect(b.files['styles.css']).toContain('.puzel-demo-lib-loader {')
    expect(b.files['styles.css']).toContain('@media (prefers-reduced-motion: reduce)')
    expect(b.files['component.tsx']).not.toContain('display: "contents"')
  })

  it('CSS sin reglas raíz → envoltorio display: contents', () => {
    const b = buildHtmlItem(base({ css: '.btn { color: red; }' }))
    expect(b.files['component.tsx']).toContain('display: "contents"')
  })

  it('HyperUI Tailwind puro → runtime react sin styles.css ni scope', () => {
    const b = buildHtmlItem(base({ name: 'boton-hyper', html: hyperUiButton, css: undefined }))
    expect(b.item.runtime).toBe('react')
    expect(b.item.css).toBeUndefined()
    expect(b.files['styles.css']).toBeUndefined()
    expect(b.files['component.tsx']).not.toContain('puzel-demo-lib')
    expect(b.item.props.text?.default).toBe('Descargar')
    expect(itemSchema.safeParse(b.item).success).toBe(true)
  })

  it('<style> embebido se extrae a styles.css aunque no haya css externo', () => {
    const b = buildHtmlItem(
      base({ name: 'embebido', css: undefined, html: '<style>.x{color:red}</style><div class="x">Hola</div>' }),
    )
    expect(b.item.runtime).toBe('html-css')
    expect(b.files['styles.css']).toContain('.puzel-demo-lib-embebido .x')
    expect(b.files['component.tsx']).not.toContain('<style')
  })

  it('bindings explícitos sustituyen a textProp', () => {
    const b = buildHtmlItem(
      base({
        name: 'card',
        html: hyperUiCard,
        css: undefined,
        categories: ['card'],
        props: [
          { name: 'title', match: 'Cómo posicionar tu SaaS', label: 'Título' },
          { kind: 'attribute', name: 'image', attribute: 'src', label: 'Imagen' },
        ],
      }),
    )
    expect(Object.keys(b.item.props).sort()).toEqual(['image', 'title'])
    expect(b.item.props.title).toEqual({ type: 'text', label: 'Título', default: 'Cómo posicionar tu SaaS' })
    expect(b.item.props.image?.default).toBe('https://example.com/foto.jpg')
  })

  it('demo opcional, componentName/fileName/scope personalizados y preview', () => {
    const b = buildHtmlItem(
      base({
        demo: true,
        componentName: 'glow button',
        fileName: 'glow-button.tsx',
        scopeClass: '.mi-scope',
        preview: { layout: 'fill', height: 400, theme: 'dark', background: '#000' },
        textProp: false,
      }),
    )
    expect(b.item.exportName).toBe('GlowButton')
    expect(b.item.files).toEqual(['glow-button.tsx'])
    expect(b.item.demo).toBe('demo.tsx')
    expect(b.files['demo.tsx']).toContain('import { GlowButton } from "./glow-button"')
    expect(b.files['demo.tsx']).toContain('export default function Demo()')
    expect(b.files['styles.css']).toContain('.mi-scope .btn')
    expect(b.item.preview).toEqual({ layout: 'fill', height: 400, theme: 'dark', background: '#000' })
    expect(b.item.props).toEqual({})
    expect(itemSchema.safeParse(b.item).success).toBe(true)
  })

  it('valida nombres y categorías', () => {
    expect(() => buildHtmlItem(base({ name: 'Mal Nombre' }))).toThrow(/kebab/)
    expect(() => buildHtmlItem(base({ library: 'Lib_X' }))).toThrow(/kebab/)
    expect(() => buildHtmlItem(base({ categories: [] }))).toThrow(/categoría/)
  })

  it('es determinista', () => {
    expect(buildHtmlItem(base())).toEqual(buildHtmlItem(base()))
  })
})

describe('cssTargetsRoot', () => {
  it.each([
    ['body { margin: 0 }', true],
    [':root { --a: 1 }', true],
    ['html, .x { color: red }', true],
    ['.body { color: red }', false],
    ['.card-body { color: red }', false],
    ['/* body {} */ .x { color: red }', false],
    ['.x { background: url(body.png) }', false],
  ])('%s → %s', (css, expected) => {
    expect(cssTargetsRoot(css)).toBe(expected)
  })
})

describe('writeRegistryItem', () => {
  const root = mkdtempSync(join(tmpdir(), 'html2jsx-test-'))
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('escribe item.json + tsx + styles.css en items/<lib>/<name>', () => {
    const r = writeRegistryItem(root, base())
    expect(r.status).toBe('written')
    const dir = join(root, 'items/demo-lib/boton-brillo')
    expect(readdirSync(dir).sort()).toEqual(['component.tsx', 'item.json', 'styles.css'])
    expect(JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')).name).toBe('boton-brillo')
    // sin carpetas temporales sobrantes
    expect(readdirSync(join(root, 'items/demo-lib'))).toEqual(['boton-brillo'])
  })

  it('no pisa un item existente salvo overwrite', () => {
    const dir = join(root, 'items/demo-lib/boton-brillo')
    writeFileSync(join(dir, 'item.json'), '{"manual":true}')
    const r = writeRegistryItem(root, base({ title: 'Otro' }))
    expect(r.status).toBe('skipped')
    expect(readFileSync(join(dir, 'item.json'), 'utf8')).toBe('{"manual":true}')

    const r2 = writeRegistryItem(root, base({ title: 'Otro' }), { overwrite: true })
    expect(r2.status).toBe('written')
    expect(JSON.parse(readFileSync(join(dir, 'item.json'), 'utf8')).title).toBe('Otro')
  })

  it('dryRun no escribe y acepta un build ya construido', () => {
    const build = buildHtmlItem(base({ name: 'seco' }))
    const r = writeRegistryItem(root, build, { dryRun: true })
    expect(r.status).toBe('dry-run')
    expect(existsSync(join(root, 'items/demo-lib/seco'))).toBe(false)
  })

  it('rechaza nombres de archivo con ..', () => {
    const build = buildHtmlItem(base({ name: 'malo' }))
    build.files['../fuera.txt'] = 'x'
    mkdirSync(join(root, 'items'), { recursive: true })
    expect(() => writeRegistryItem(root, build)).toThrow(/inválido/)
  })
})
