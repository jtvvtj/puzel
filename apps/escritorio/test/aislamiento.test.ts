import { describe, expect, it } from 'vitest'
import { AVISO, avisoFijo, deAfuera, GUIA, marcoPermitido, paginaAviso, sinAislamiento } from '../src/aislamiento'

describe('Puzel sin el aislamiento de Chromium', () => {
  it('se da cuenta de cómo se abrió', () => {
    expect(sinAislamiento(['puzel'], {})).toBe(false)
    expect(sinAislamiento(['puzel', '--no-sandbox'], {})).toBe(true)
    expect(sinAislamiento(['puzel'], { ELECTRON_DISABLE_SANDBOX: '1' })).toBe(true)
    expect(sinAislamiento(['puzel'], {}, true)).toBe(true)
  })
  it('con aislamiento, los marcos muestran la app de la persona y páginas https como siempre', () => {
    for (const u of ['puzel://piezas/preview.html', 'http://127.0.0.1:5173/', 'https://ejemplo.com/', 'about:blank']) expect(marcoPermitido(u, false)).toBe(true)
    expect(marcoPermitido('http://ejemplo.com/', false)).toBe(false)
  })
  it('sin aislamiento, dentro de Puzel solo carga lo de Puzel', () => {
    for (const u of ['http://127.0.0.1:5173/', 'https://ejemplo.com/', 'data:text/html,x', 'blob:puzel://app/1', 'http://localhost:3000/']) expect(marcoPermitido(u, true)).toBe(false)
    for (const u of ['puzel://piezas/preview.html', 'about:blank', `puzel://app${AVISO}?u=x`]) expect(marcoPermitido(u, true)).toBe(true)
  })
  it('sin aislamiento, la página de Puzel no trae nada de internet', () => {
    const a = deAfuera(true)
    for (const v of Object.values(a)) expect(v).not.toMatch(/https:|127\.0\.0\.1/)
    expect(deAfuera(false).frame).toContain('http://127.0.0.1:*')
  })
  it('en lugar de la app, un aviso sin código con el botón para el navegador', () => {
    const h = paginaAviso('http://127.0.0.1:5173/"><script>alert(1)</script>')
    expect(h).not.toContain('<script')
    expect(h).toContain('Abrir en el navegador')
    expect(h).toContain('target="_blank"')
    expect(paginaAviso('javascript:alert(1)')).not.toContain('javascript:')
    expect(avisoFijo()).toContain(GUIA)
    expect(avisoFijo()).not.toContain('<script')
  })
})
