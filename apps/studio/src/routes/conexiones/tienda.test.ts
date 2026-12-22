import { describe, expect, it } from 'vitest'
import { paisDelSistema } from './TiendaPage'

describe('Tienda de conexiones', () => {
  it('deduce el país por la región del idioma del sistema', () => {
    expect(paisDelSistema(['es-CL', 'es'])).toBe('CL')
    expect(paisDelSistema(['en', 'pt-br'])).toBe('BR')
    expect(paisDelSistema(['es-419'])).toBe('')
    expect(paisDelSistema(['zh'])).toBe('')
  })
})
