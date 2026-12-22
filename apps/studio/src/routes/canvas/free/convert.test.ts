import { describe, expect, it } from 'vitest'
import { generatePageSource } from '@puzel/exporter'
import { toPuck } from './convert'
import { emptyDoc, sanitizeFree, type FreeDoc, type FreeEl } from './model'

const el = (id: string, type: FreeEl['type'], x: number, y: number, w: number, h: number, props: Record<string, unknown> = {}): FreeEl => ({ id, type, x, y, w, h, props })
const doc = (elements: FreeEl[]): FreeDoc => ({ ...emptyDoc('desktop'), elements })
const types = (n: { type: string; props: Record<string, unknown> }): unknown => {
  const kids = (['items', 'children'] as const).flatMap((k) => (Array.isArray(n.props[k]) ? (n.props[k] as typeof n[]) : []))
  return kids.length ? { [n.type]: kids.map(types) } : n.type
}

describe('Convertir en página', () => {
  it('mesa vacía → página vacía', () => {
    expect(toPuck(emptyDoc()).content).toEqual([])
  })
  it('texto sobre una imagen → capa con la imagen de fondo y el texto encima', () => {
    const d = doc([el('foto', 'image', 100, 100, 800, 400, { src: 'https://x.test/a.jpg', radius: 24 }), el('t', 'text', 300, 250, 400, 60, { text: 'Hola', size: 48, weight: '800', color: '#ffffff', align: 'center' })])
    const page = toPuck(d)
    const json = JSON.stringify(page)
    expect(json).toContain('"image":"https://x.test/a.jpg"')
    expect(json).toContain('"type":"FreeText"')
    expect(json).toContain('"tag":"h1"')
  })
  it('lado a lado → fila que se apila en móvil, y el código exportado compila a JSX válido', () => {
    const d = doc([
      el('a', 'shape', 80, 80, 300, 200, { fill: '#ff0000', radius: 8 }),
      el('b', 'button', 420, 120, 160, 48, { label: 'Ir', background: '#000000', color: '#ffffff', size: 15, radius: 10 }),
    ])
    const page = toPuck(d)
    expect(JSON.stringify(page)).toContain('"direction":"row"')
    const { code, warnings } = generatePageSource(page, { items: [], libraries: [] })
    expect(warnings).toEqual([])
    expect(code).toContain('flex-col sm:flex-row')
    expect(code).toContain('"width":"300px"')
  })
  it('sanea lo guardado: descarta tipos y componentes desconocidos, URLs y colores inseguros', () => {
    const d = sanitizeFree(
      {
        device: 'tablet',
        background: 'url(javascript:x)',
        elements: [
          { id: 'a', type: 'image', x: 0, y: 0, w: 10, h: 10, props: { src: 'javascript:alert(1)' } },
          { id: 'b', type: 'component', x: 0, y: 0, w: 10, h: 10, props: { item: 'no/existe' } },
          { id: 'c', type: 'component', x: 0, y: 0, w: 10, h: 10, props: { item: 'ok/si', props: { title: 'x', onClick: { a: 1 }, 'bad key': 1 } } },
          { id: 'd', type: 'text', x: 'NaN', y: 1e9, w: 0, h: 5, props: { text: 'hola', color: 'red;}', size: 9999 } },
        ],
      },
      (id) => id === 'ok/si',
    )!
    expect(d.device).toBe('tablet')
    expect(d.background).toBe('#ffffff')
    expect(d.elements.map((e) => e.id)).toEqual(['a', 'c', 'd'])
    expect(d.elements[0]!.props.src).toBe('')
    expect(d.elements[1]!.props.props).toEqual({ title: 'x' })
    expect(d.elements[2]!.props).toMatchObject({ color: '#18181b', size: 200 })
    expect(d.elements[2]!.y).toBe(40000)
  })
  void types
  it('la letra elegida en «Íconos y letras» se guarda saneada y llega al código exportado', () => {
    const d = sanitizeFree({ device: 'desktop', elements: [
      { id: 't', type: 'text', x: 80, y: 80, w: 400, h: 60, props: { text: 'Hola', size: 40, font: 'Lora' } },
      { id: 'b', type: 'button', x: 80, y: 200, w: 160, h: 48, props: { label: 'Ir', font: 'Comic"; background:url(x)' } },
    ] }, () => false)!
    expect(d.elements[0]!.props.font).toBe('Lora')
    // una letra que no está en la lista no se guarda
    expect(d.elements[1]!.props).not.toHaveProperty('font')
    const json = JSON.stringify(toPuck(d))
    expect(json).toContain('Lora Variable')
    const { code } = generatePageSource(toPuck(d), { items: [], libraries: [] })
    expect(code).toContain('fontFamily')
    expect(code).toContain('Lora Variable')
  })
  it('un ícono guarda su nombre, color y grosor saneados (para volver a dibujarlo)', () => {
    const d = sanitizeFree({ elements: [
      { id: 'i', type: 'image', x: 0, y: 0, w: 96, h: 96, props: { src: 'data:image/svg+xml;base64,PHN2Zy8+', icono: 'Heart', iconoColor: '#ff0000', iconoTrazo: 'gruesa' } },
      { id: 'j', type: 'image', x: 0, y: 0, w: 96, h: 96, props: { src: 'https://x.test/a.png', icono: '<script>', iconoColor: 'red;x', iconoTrazo: 'nada' } },
    ] }, () => false)!
    expect(d.elements[0]!.props).toMatchObject({ icono: 'Heart', iconoColor: '#ff0000', iconoTrazo: 'gruesa' })
    expect(d.elements[1]!.props).not.toHaveProperty('icono')
  })
})
