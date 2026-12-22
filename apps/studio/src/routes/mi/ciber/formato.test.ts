import { describe, expect, it } from 'vitest'
import { celdas24, dinero, enMarcha, mmsS, numero, pruebaDominio, repartir, soloDominio } from './formato'
import type { Hallazgo } from './tipos'

describe('ciberseguridad: formatos', () => {
  it('la rejilla siempre tiene 24 celdas, rellenando con pendientes', () => {
    expect(celdas24([])).toHaveLength(24)
    expect(celdas24(['frenado', 'entro'])).toEqual(['frenado', 'entro', ...Array.from({ length: 22 }, () => 'pendiente')])
    expect(celdas24(Array.from({ length: 30 }, () => 'frenado' as const))).toHaveLength(24)
  })

  it('los minutos con decimales se ven como mm:ss', () => {
    expect(mmsS(11.4)).toBe('11:24')
    expect(mmsS(0)).toBe('00:00')
    expect(mmsS(2)).toBe('02:00')
    expect(mmsS(65.5)).toBe('65:30')
  })

  it('el dinero lleva US$ delante, con decimales solo cuando hacen falta', () => {
    expect(dinero(0.31, 'es')).toBe('US$ 0,31')
    expect(dinero(2, 'es')).toBe('US$ 2')
    expect(dinero(0.31, 'en')).toBe('US$ 0.31')
  })

  it('los números grandes llevan el separador del idioma', () => {
    expect(numero(1240, 'es')).toBe('1.240')
    expect(numero(1240, 'en')).toBe('1,240')
    expect(numero(7, 'es')).toBe('7')
  })

  it('solo corriendo y preparando siguen en marcha', () => {
    expect((['preparando', 'corriendo', 'termino', 'cortado', 'freno_tope', 'sin_ia'] as const).map((estado) => enMarcha({ estado }))).toEqual([true, true, false, false, false, false])
    expect(enMarcha(null)).toBe(false)
  })

  it('los descartados no cuentan ni se mandan a arreglar', () => {
    const hs = (['descartado', 'nuevo', 'arreglado', 'verificado'] as const).map((estado, i): Hallazgo => ({ n: i, severidad: 'alta', titulo: '', que: '', evidencia: '', estado }))
    const r = repartir(hs)
    expect([r.cuentan, r.pendientes, r.descartados].map((x) => x.map((h) => h.n))).toEqual([[1, 2, 3], [1], [0]])
  })

  it('del sitio publicado queda el dominio, y del detalle el código que hay que poner', () => {
    expect(soloDominio(' https://MiTienda.com/a?b ')).toBe('mitienda.com')
    expect(pruebaDominio('Pon este texto: puzel-verifica-00ff12ab — o sube…', 'mitienda.com')).toEqual({ nombre: '_puzel.mitienda.com', texto: 'puzel-verifica-00ff12ab', archivo: 'https://mitienda.com/.well-known/puzel-verifica-00ff12ab.txt' })
    expect(pruebaDominio('«x» no parece un dominio', 'x')).toBeNull()
  })
})
