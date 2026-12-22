import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ICONOS, IconoTipoApp } from './IconoTipoApp'

// la lista de verdad, la del motor: si allá se agrega un tipo, acá falta su ícono
const src = readFileSync(join(__dirname, '../../../../packages/puzel/src/reglas.ts'), 'utf8')
const delMotor = [...(/export const TIPOS = \[([^\]]*)\]/.exec(src)?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1]!)
const todos = [...delMotor, 'pagina', 'otra']
const pinta = (tipo: string) => renderToStaticMarkup(<IconoTipoApp tipo={tipo} />)
const dibujo = (tipo: string) => pinta(tipo).replace(/<rect width="24"[^>]*>(<\/rect>)?/, '')

/** Contraste del blanco sobre un color (WCAG). */
const conBlanco = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
}

describe('íconos de los tipos de app', () => {
  it('cada tipo del motor, pagina y otra tienen ícono propio', () => {
    expect(delMotor.length).toBeGreaterThanOrEqual(14)
    expect(todos.filter((k) => !Object.hasOwn(ICONOS, k))).toEqual([])
    expect(new Set(todos.map(dibujo)).size).toBe(todos.length)
  })

  it('un tipo desconocido cae en «otra»', () => {
    for (const k of ['no-existe', '', 'constructor']) expect(pinta(k)).toBe(pinta('otra'))
  })

  it('el dibujo blanco se distingue del fondo (3:1 o más)', () => {
    expect(Object.entries(ICONOS).filter(([, i]) => conBlanco(i.color) < 3).map(([k]) => k)).toEqual([])
  })

  it('es decorativo y respeta el tamaño', () => {
    const svg = renderToStaticMarkup(<IconoTipoApp tipo="tienda" tamano={32} className="mt-1" />)
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).toContain('width="32" height="32"')
    expect(svg).toContain('class="mt-1"')
  })
})
