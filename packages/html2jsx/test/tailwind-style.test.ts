import { describe, expect, it } from 'vitest'
import {
  analyzeTailwind,
  convertHtml,
  cssPropertyToCamel,
  extractClasses,
  extractTailwindClasses,
  isPureTailwind,
  isTailwindClass,
  parseStyleAttribute,
  styleStringToObject,
  suggestRuntime,
  toRegistryProps,
} from '../src/index'
import { flowbiteForm, flowbiteToggle, hyperUiButton, hyperUiCard, uiverseButton, uiverseCheckbox } from './fixtures'

describe('isTailwindClass', () => {
  const yes = [
    'flex',
    'hidden',
    'sr-only',
    'bg-red-500',
    'text-white',
    'px-12',
    'gap-x-1.5',
    'size-5',
    'shrink-0',
    '-mt-2',
    '!font-bold',
    'font-bold!',
    'w-1/2',
    'text-sm/6',
    'bg-black/50',
    'rounded-xl',
    'shadow-xs',
    'ring-1',
    'ring-inset',
    'tracking-tight',
    'transition-colors',
    'duration-300',
    'line-clamp-3',
    'bg-linear-to-r',
    'w-[calc(100%-2rem)]',
    'bg-(--brand)',
    '[mask-type:luminance]',
    'hover:bg-blue-600/50',
    'md:flex',
    'dark:bg-gray-800',
    'focus:ring-4',
    'focus:outline-hidden',
    'group-hover:underline',
    'peer-checked:after:translate-x-full',
    'rtl:peer-checked:after:-translate-x-full',
    "after:content-['']",
    'after:start-[2px]',
    '[&>svg]:size-4',
  ]
  const no = ['button', 'loader', 'checkmark', 'btn-text', 'card', 'my-component', 'glow', '']

  it.each(yes)('reconoce %s', (c) => expect(isTailwindClass(c)).toBe(true))
  it.each(no)('no reconoce "%s"', (c) => expect(isTailwindClass(c)).toBe(false))
})

describe('análisis de snippets', () => {
  it('extractClasses devuelve clases únicas en orden', () => {
    expect(extractClasses('<div class="a b  a"><span class="c b"></span><svg class="d"></svg></div>')).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
  })

  it('HyperUI y Flowbite son Tailwind puro → runtime react', () => {
    for (const html of [hyperUiButton, hyperUiCard, flowbiteToggle, flowbiteForm]) {
      expect(isPureTailwind(html)).toBe(true)
      expect(suggestRuntime(html)).toBe('react')
    }
  })

  it('Uiverse con CSS propio → html-css', () => {
    expect(isPureTailwind(uiverseButton.html, uiverseButton.css)).toBe(false)
    expect(suggestRuntime(uiverseCheckbox.html, uiverseCheckbox.css)).toBe('html-css')
  })

  it('clases propias sin CSS tampoco son Tailwind puro', () => {
    const a = analyzeTailwind('<button class="button">x</button>')
    expect(a.isPure).toBe(false)
    expect(a.other).toEqual(['button'])
  })

  it('una <style> embebida o CSS externo impiden que sea puro; un CSS solo con comentarios no', () => {
    expect(isPureTailwind('<style>.a{}</style><div class="flex"></div>')).toBe(false)
    expect(isPureTailwind('<div class="flex"></div>', '.x { color: red }')).toBe(false)
    expect(isPureTailwind('<div class="flex"></div>', '/* sin reglas */  ')).toBe(true)
  })

  it('sin clases no es puro', () => {
    expect(isPureTailwind('<div>hola</div>')).toBe(false)
  })

  it('umbral y estadísticas', () => {
    const a = analyzeTailwind('<div class="flex p-4 card" style="color: red"></div>', '', 0.5)
    expect(a.tailwind).toEqual(['flex', 'p-4'])
    expect(a.ratio).toBeCloseTo(2 / 3)
    expect(a.hasInlineStyle).toBe(true)
    expect(a.isPure).toBe(true)
    expect(extractTailwindClasses('<div class="flex card"></div>')).toEqual(['flex'])
  })
})

describe('style', () => {
  it('cssPropertyToCamel', () => {
    expect(cssPropertyToCamel('background-color')).toBe('backgroundColor')
    expect(cssPropertyToCamel('-webkit-text-stroke')).toBe('WebkitTextStroke')
    expect(cssPropertyToCamel('-moz-appearance')).toBe('MozAppearance')
    expect(cssPropertyToCamel('-ms-transform')).toBe('msTransform')
    expect(cssPropertyToCamel('--my-var')).toBe('--my-var')
    expect(cssPropertyToCamel('COLOR')).toBe('color')
  })

  it('parseStyleAttribute respeta paréntesis, comillas y comentarios', () => {
    expect(
      parseStyleAttribute(
        "background: url('data:image/svg+xml;utf8,<svg></svg>'); /* c: d */ font-family: \"A;B\", serif; color: red !important;;",
      ),
    ).toEqual([
      { key: 'background', value: "url('data:image/svg+xml;utf8,<svg></svg>')", important: false },
      { key: 'fontFamily', value: '"A;B", serif', important: false },
      { key: 'color', value: 'red', important: true },
    ])
  })

  it('descarta declaraciones inválidas o vacías', () => {
    expect(parseStyleAttribute('color:; : red; 1abc: x; width: 10px')).toEqual([
      { key: 'width', value: '10px', important: false },
    ])
  })

  it('styleStringToObject', () => {
    expect(styleStringToObject('margin-top: 4px; --x: 1')).toEqual({ marginTop: '4px', '--x': '1' })
  })
})

describe('toRegistryProps', () => {
  it('convierte las props generadas al formato item.json (sin className)', () => {
    const r = convertHtml(hyperUiButton, { componentName: 'B', textProp: true, classNameProp: true })
    expect(toRegistryProps(r.props)).toEqual({ text: { type: 'text', label: 'Texto', default: 'Descargar' } })
  })
})
