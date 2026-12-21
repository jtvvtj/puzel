import { describe, expect, it } from 'vitest'
import { generatePageSource } from '../src/page'
import { PRIMITIVES, safeColor } from '../src/primitives'

const manifest = { items: [], libraries: [] }

describe('primitivas del modo libre', () => {
  it('no aparecen en las categorías del panel', () => {
    const free = PRIMITIVES.filter((p) => p.category === 'free').map((p) => p.name)
    expect(free).toEqual(['FreeGroup', 'FreeLayer', 'FreeText', 'FreeImage', 'FreeShape', 'FreeButton'])
  })
  it('exportan medidas exactas como estilos en línea', () => {
    const data = {
      content: [
        {
          type: 'FreeGroup',
          props: { id: 'g', direction: 'row', gap: 23, padding: 8, align: 'center', justify: 'start', stackOnMobile: true, width: 0, items: [{ type: 'FreeText', props: { id: 't', text: 'Hola <mundo>', tag: 'h1', size: 40, weight: '700', color: '#112233', align: 'center', width: 300 } }] },
        },
      ],
    }
    const { code } = generatePageSource(data, manifest)
    expect(code).toContain('"gap":"23px"')
    expect(code).toContain('flex-col sm:flex-row')
    expect(code).toContain('"fontSize":"40px"')
    expect(code).toMatch(/<h1/)
    expect(code).toContain('{"Hola <mundo>"}') // texto como string JS, nunca como JSX
  })
  it('colores y URLs inseguros se descartan', () => {
    expect(safeColor('#fff')).toBe('#fff')
    expect(safeColor('rgba(1, 2, 3, 0.5)')).toBe('rgba(1, 2, 3, 0.5)')
    expect(safeColor('red;background:url(x)')).toBe('')
    expect(safeColor('var(--x)')).toBe('')
    const layer = PRIMITIVES.find((p) => p.name === 'FreeLayer')!
    const spec = layer.spec!({ image: 'javascript:alert(1)', background: 'expression(x)' }) as { style: Record<string, string> }
    expect(spec.style.backgroundImage).toBeUndefined()
    expect(spec.style.backgroundColor).toBeUndefined()
  })
})

describe('letras de los textos libres', () => {
  it('solo pasan nombres de letras: nada de CSS ni URLs', async () => {
    const { safeFont } = await import('../src/primitives')
    expect(safeFont('"Lora Variable", "Lora", Georgia, serif')).toBe('"Lora Variable", "Lora", Georgia, serif')
    expect(safeFont('x; background:url(javascript:alert(1))')).toBe('')
    expect(safeFont('a</style>')).toBe('')
    expect(safeFont(5)).toBe('5')
    expect(safeFont(null)).toBe('')
  })
})
