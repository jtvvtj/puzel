import { describe, expect, it } from 'vitest'
import { tipoDeCategoria } from './categorias-hechas'
import { TEXTOS } from './idioma'

describe('categorías de «Apps ya hechas» por identificador', () => {
  it('da el nombre de la categoría en cada idioma (el mismo que manda el motor)', () => {
    expect(tipoDeCategoria('programas-base', 'es')).toBe('Programas de base (bases de datos, Git, emuladores…)')
    expect(tipoDeCategoria('programas-base', 'en')).toBe(TEXTOS.en['servicios-gasto.hechas.categoria.programas_base'])
    expect(tipoDeCategoria('programas-base', 'zh')).toBe(TEXTOS.zh['servicios-gasto.hechas.categoria.programas_base'])
    expect(tipoDeCategoria('programas-base', 'en')).not.toBe(tipoDeCategoria('programas-base', 'es'))
  })
  it('no acepta identificadores desconocidos ni raros', () => {
    expect(tipoDeCategoria('no-existe')).toBeUndefined()
    expect(tipoDeCategoria('../x')).toBeUndefined()
    expect(tipoDeCategoria('')).toBeUndefined()
  })
})
