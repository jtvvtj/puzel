import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { paisDelSistema } from './TiendaPage'
import { conBandera, TIPOS } from './tienda-visual'

const raiz = join(__dirname, '../../../../..')
const ymls = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? ymls(join(d, e.name)) : e.name.endsWith('.yml') ? [join(d, e.name)] : []))

describe('Tienda de conexiones', () => {
  it('deduce el país por la región del idioma del sistema', () => {
    expect(paisDelSistema(['es-CL', 'es'])).toBe('CL')
    expect(paisDelSistema(['en', 'pt-br'])).toBe('BR')
    expect(paisDelSistema(['es-419'])).toBe('')
    expect(paisDelSistema(['zh'])).toBe('')
  })

  it('cada país del catálogo tiene su bandera', () => {
    const paises = new Set(ymls(join(raiz, 'data/conexiones')).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/paises:\s*\[([^\]]*)\]/g)].flatMap((m) => (m[1] ?? '').split(',').map((x) => x.trim()).filter(Boolean))))
    paises.delete('global')
    expect(paises.size).toBeGreaterThan(50)
    expect([...paises].filter((p) => !conBandera(p))).toEqual([])
  })

  it('cada tipo de conexión tiene su ícono y su color', () => {
    const src = readFileSync(join(raiz, 'packages/puzel/src/conexiones.ts'), 'utf8')
    const tipos = [...(/CATEGORIAS = \[([^\]]*)\]/.exec(src)?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((m) => m[1] ?? '')
    expect(tipos.length).toBeGreaterThan(5)
    expect(tipos.filter((k) => !TIPOS[k])).toEqual([])
    expect(new Set(tipos.map((k) => TIPOS[k]?.color)).size).toBe(tipos.length)
  })
})
