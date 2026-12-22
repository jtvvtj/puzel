import { describe, expect, it } from 'vitest'
import { scopeCss, scopeCssDetailed } from '../src/index'
import { uiverseButton, uiverseCheckbox, uiverseLoader } from './fixtures'

/** Normaliza espacios para comparar CSS sin depender del formato. */
const flat = (css: string) => css.replace(/\s+/g, ' ').trim()

describe('scopeCss: selectores', () => {
  it('prefija selectores simples, listas y combinadores', () => {
    expect(flat(scopeCss('.a, .b > span, ul li + li, a ~ b { color: red }', 's'))).toBe(
      '.s .a, .s .b > span, .s ul li + li, .s a ~ b { color: red }',
    )
  })

  it('acepta el scope con o sin punto inicial', () => {
    expect(flat(scopeCss('.a{}', '.s'))).toBe('.s .a{}')
  })

  it('rechaza un scopeClass que no es una clase válida', () => {
    expect(() => scopeCss('.a{}', 'no válido')).toThrow(/scopeClass inválido/)
    expect(() => scopeCss('.a{}', '1abc')).toThrow()
  })

  it(':root, html, body y :host se convierten en el propio scope', () => {
    const out = flat(scopeCss(':root { --c: red } html, body { margin: 0 } :host { display: block }', 's'))
    expect(out).toBe('.s { --c: red } .s { margin: 0 } .s { display: block }')
  })

  it('funde clases/estados de body/html con el scope', () => {
    expect(flat(scopeCss('body.dark .btn:hover::before { color: blue }', 's'))).toBe(
      '.s.dark .btn:hover::before { color: blue }',
    )
    expect(flat(scopeCss('html > body .x { a: b }', 's'))).toBe('.s .x { a: b }')
    expect(flat(scopeCss('body > .x { a: b }', 's'))).toBe('.s > .x { a: b }')
    expect(flat(scopeCss(':root[data-theme="dark"] .x { a: b }', 's'))).toBe('.s[data-theme="dark"] .x { a: b }')
  })

  it('no confunde :root con pseudo-clases funcionales ni con clases que contienen "body"', () => {
    expect(flat(scopeCss('.body .x { a: b }', 's'))).toBe('.s .body .x { a: b }')
    expect(flat(scopeCss('tbody td { a: b }', 's'))).toBe('.s tbody td { a: b }')
  })

  it('selector universal y pseudo-elementos', () => {
    expect(flat(scopeCss('*, *::before, *::after { box-sizing: border-box }', 's'))).toBe(
      '.s *, .s *::before, .s *::after { box-sizing: border-box }',
    )
  })

  it('pseudo-clases funcionales y atributos', () => {
    expect(flat(scopeCss('input[type="checkbox"]:checked + label, :is(.a, .b) .c { x: y }', 's'))).toBe(
      '.s input[type="checkbox"]:checked + label, .s :is(.a, .b) .c { x: y }',
    )
  })

  it('no duplica el prefijo si ya está en el scope', () => {
    expect(flat(scopeCss('.s .a { x: y }', 's'))).toBe('.s .a { x: y }')
  })

  it('deduplica selectores que colapsan en el mismo', () => {
    expect(flat(scopeCss('html, body, :root { margin: 0 }', 's'))).toBe('.s { margin: 0 }')
  })

  it('CSS anidado: solo se prefija la regla exterior', () => {
    expect(flat(scopeCss('.a { .b { color: red } &:hover { color: blue } }', 's'))).toBe(
      '.s .a { .b { color: red } &:hover { color: blue } }',
    )
  })

  it('rootSelectors personalizados', () => {
    expect(flat(scopeCss('#app .x { a: b } body { c: d }', 's', { rootSelectors: [] }))).toBe(
      '.s #app .x { a: b } .s body { c: d }',
    )
  })

  it('conserva comentarios y declaraciones intactas', () => {
    const out = scopeCss('/* hola */\n.a { background: url("x;y.png"); content: "{}" }', 's')
    expect(out).toContain('/* hola */')
    expect(out).toContain('url("x;y.png")')
    expect(out).toContain('content: "{}"')
  })
})

describe('scopeCss: at-rules', () => {
  it('entra en @media, @supports, @container y @layer', () => {
    const css = `@media (max-width: 600px) { .a { x: y } body { font-size: 12px } }
@supports (display: grid) { .g { display: grid } }
@container card (min-width: 300px) { .t { x: y } }
@layer base { h1 { x: y } }`
    const out = flat(scopeCss(css, 's'))
    expect(out).toContain('@media (max-width: 600px) { .s .a { x: y } .s { font-size: 12px } }')
    expect(out).toContain('@supports (display: grid) { .s .g { display: grid } }')
    expect(out).toContain('@container card (min-width: 300px) { .s .t { x: y } }')
    expect(out).toContain('@layer base { .s h1 { x: y } }')
  })

  it('media anidadas', () => {
    expect(flat(scopeCss('@media screen { @media (hover: hover) { .a:hover { x: y } } }', 's'))).toBe(
      '@media screen { @media (hover: hover) { .s .a:hover { x: y } } }',
    )
  })

  it('no toca los selectores de @keyframes (from/to/%) ni @font-face/@property/@page', () => {
    const css = `@keyframes spin { from { transform: rotate(0) } 50% { opacity: .5 } to { transform: rotate(1turn) } }
@-webkit-keyframes spin { 0% { opacity: 0 } }
@font-face { font-family: X; src: url(a.woff2) }
@property --angle { syntax: '<angle>'; inherits: false; initial-value: 0deg }
@page { margin: 1cm }`
    const out = flat(scopeCss(css, 's'))
    expect(out).not.toContain('.s from')
    expect(out).not.toContain('.s 50%')
    expect(out).not.toContain('.s 0%')
    expect(out).toContain('@keyframes spin { from { transform: rotate(0) }')
    expect(out).toContain('@font-face { font-family: X; src: url(a.woff2) }')
    expect(out).toContain('@property --angle')
  })

  it('sin renameKeyframes los nombres se conservan', () => {
    const r = scopeCssDetailed('@keyframes a { to { x: y } } .b { animation: a 1s }', 's')
    expect(r.keyframes).toEqual({})
    expect(flat(r.css)).toBe('@keyframes a { to { x: y } } .s .b { animation: a 1s }')
  })
})

describe('scopeCss: renombrado de keyframes', () => {
  it('renombra definiciones (con prefijo de proveedor) y sus usos', () => {
    const css = `@keyframes spin { to { transform: rotate(1turn) } }
@-webkit-keyframes spin { to { transform: rotate(1turn) } }
.a { animation: spin 1s linear infinite, fade 2s }
.b { animation-name: spin; -webkit-animation: spin 2s }
@media (min-width: 1px) { .c { animation: 1s ease-in spin } }`
    const r = scopeCssDetailed(css, 's', { renameKeyframes: true })
    expect(r.keyframes).toEqual({ spin: 'spin-s' })
    const out = flat(r.css)
    expect(out).toContain('@keyframes spin-s')
    expect(out).toContain('@-webkit-keyframes spin-s')
    // `fade` no está definido aquí: se respeta
    expect(out).toContain('animation: spin-s 1s linear infinite, fade 2s')
    expect(out).toContain('animation-name: spin-s')
    expect(out).toContain('-webkit-animation: spin-s 2s')
    expect(out).toContain('animation: 1s ease-in spin-s')
  })

  it('nombres entre comillas y función personalizada', () => {
    const r = scopeCssDetailed('@keyframes "pulse" { to { x: y } } .a { animation: pulse 1s }', 's', {
      renameKeyframes: (n) => `puzel-${n}`,
    })
    expect(r.keyframes).toEqual({ pulse: 'puzel-pulse' })
    expect(flat(r.css)).toContain('@keyframes puzel-pulse')
    expect(flat(r.css)).toContain('animation: puzel-pulse 1s')
  })

  it('no renombra palabras parecidas (spinner ≠ spin) ni valores dentro de funciones', () => {
    const r = scopeCssDetailed(
      '@keyframes spin { to { x: y } } .a { animation: spinner 1s cubic-bezier(0.1, 0.2, 0.3, 0.4) }',
      's',
      { renameKeyframes: true },
    )
    expect(flat(r.css)).toContain('animation: spinner 1s cubic-bezier(0.1, 0.2, 0.3, 0.4)')
  })
})

describe('scopeCss: snippets reales (forma Uiverse)', () => {
  it('botón con body y keyframes', () => {
    const r = scopeCssDetailed(uiverseButton.css, 'uv-btn', { renameKeyframes: true })
    const out = flat(r.css)
    expect(out).toContain('.uv-btn .btn {')
    expect(out).toContain('.uv-btn .btn:hover .btn-text')
    expect(out).toContain('.uv-btn { background: #16161a; }')
    expect(out).toContain('@keyframes glow-uv-btn')
    expect(out).toContain('animation: glow-uv-btn 2s ease-in-out infinite')
    expect(out).toContain('0%, 100% { box-shadow')
  })

  it('checkbox con combinadores y pseudo-elementos', () => {
    const out = flat(scopeCss(uiverseCheckbox.css, 'uv'))
    expect(out).toContain('.uv .container input:checked ~ .checkmark')
    expect(out).toContain('.uv .checkmark:after')
  })

  it('loader con :root, nth-child y media reduce-motion', () => {
    const out = flat(scopeCss(uiverseLoader.css, 'uv'))
    expect(out).toContain('.uv { --dot: 12px; }')
    expect(out).toContain('.uv .dot:nth-child(2)')
    expect(out).toContain('@media (prefers-reduced-motion: reduce) { .uv .dot { animation: none; } }')
  })

  it('es idempotente', () => {
    const once = scopeCss(uiverseLoader.css, 'uv')
    expect(scopeCss(once, 'uv')).toBe(once)
  })
})
