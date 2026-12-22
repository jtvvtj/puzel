import { describe, expect, it } from 'vitest'
import { compararRutas, filas, gruposVisibles, objetivo, seleccionar, type Fila } from './arbol'
import { desdeViejo, esInterno } from './api'
import type { Cambio, Grupo } from './tipos'

const c = (ruta: string, grupo: Grupo, letra: Cambio['letra'] = 'M', estado: Cambio['estado'] = 'MODIFIED', interno = false): Cambio => ({ ruta, grupo, letra, estado, interno, secreto: false, mas: null, menos: null, binario: false })
const G = (x: Partial<Record<Grupo, Cambio[]>>): Record<Grupo, Cambio[]> => ({ merge: [], indice: [], arbol: [], sinSeguir: [], ...x })
const base = { modo: 'lista' as const, orden: 'ruta' as const, verInternos: false, plegadas: new Set<string>() }
const nombres = (fs: Fila[]) => fs.map((f) => (f.tipo === 'grupo' ? `[${f.grupo} ${f.n}]` : f.tipo === 'carpeta' ? `${'  '.repeat(f.nivel - 2)}${f.nombre}/` : `${'  '.repeat(f.nivel - 2)}${f.cambio.ruta.split('/').pop()}`))

describe('grupos de la vista', () => {
  it('«Cambios» siempre se ve (aunque esté vacío); merge e índice solo con algo; sin seguir va dentro de Cambios', () => {
    expect(gruposVisibles(G({}), false).map((g) => g.grupo)).toEqual(['cambios'])
    const g = gruposVisibles(G({ merge: [c('a', 'merge', '!')], indice: [c('b', 'indice')], arbol: [c('c', 'arbol')], sinSeguir: [c('d', 'sinSeguir', 'U')] }), false)
    expect(g.map((x) => [x.grupo, x.recursos.length])).toEqual([['merge', 1], ['indice', 1], ['cambios', 2]])
  })
  it('los internos se esconden salvo que se pidan', () => {
    const gs = G({ arbol: [c('src/a.ts', 'arbol'), c('.opencode/x.json', 'arbol', 'M', 'MODIFIED', true)] })
    expect(filas(gs, base).length).toBe(2)
    expect(filas(gs, { ...base, verInternos: true }).length).toBe(3)
  })
})

describe('lista', () => {
  const gs = G({ arbol: [c('src/zeta.ts', 'arbol'), c('b.ts', 'arbol', 'D', 'DELETED'), c('src/lib/a10.ts', 'arbol'), c('src/lib/a2.ts', 'arbol', 'U', 'UNTRACKED')] })
  it('por ruta (defecto de VS Code): los archivos antes que las carpetas de su nivel, números naturales', () => {
    expect(nombres(filas(gs, base))).toEqual(['[cambios 4]', 'b.ts', 'zeta.ts', 'a2.ts', 'a10.ts'])
  })
  it('por nombre', () => {
    expect(nombres(filas(gs, { ...base, orden: 'nombre' }))).toEqual(['[cambios 4]', 'a2.ts', 'a10.ts', 'b.ts', 'zeta.ts'])
  })
  it('por estado (compara el texto del estado y luego la ruta)', () => {
    const te = (x: Cambio) => ({ MODIFIED: 'Modificado', DELETED: 'Eliminado', UNTRACKED: 'Sin seguimiento' })[x.estado as 'MODIFIED']
    expect(nombres(filas(gs, { ...base, orden: 'estado', textoEstado: te }))).toEqual(['[cambios 4]', 'b.ts', 'zeta.ts', 'a10.ts', 'a2.ts'])
  })
  it('un grupo plegado no muestra sus archivos', () => {
    expect(nombres(filas(gs, { ...base, plegadas: new Set(['g:cambios']) }))).toEqual(['[cambios 4]'])
  })
  it('compararRutas', () => expect(['b', 'a/z', 'a/b/c', 'A1'].sort(compararRutas)).toEqual(['A1', 'b', 'a/z', 'a/b/c']))
})

describe('árbol', () => {
  const gs = G({ arbol: [c('apps/studio/src/a.ts', 'arbol'), c('apps/studio/src/b.ts', 'arbol', 'D', 'DELETED'), c('apps/x.md', 'arbol', 'U', 'UNTRACKED'), c('raiz.ts', 'arbol')] })
  it('carpetas primero, y las de un solo hijo se compactan', () => {
    expect(nombres(filas(gs, { ...base, modo: 'arbol' }))).toEqual(['[cambios 4]', 'apps/', '  studio/src/', '    a.ts', '    b.ts', '  x.md', 'raiz.ts'])
  })
  it('plegar una carpeta esconde lo de adentro; la carpeta lleva la letra de sus hijos sin contar los borrados', () => {
    const fs = filas(gs, { ...base, modo: 'arbol', plegadas: new Set(['d:cambios:apps/studio/src']) })
    expect(nombres(fs)).toEqual(['[cambios 4]', 'apps/', '  studio/src/', '  x.md', 'raiz.ts'])
    const src = fs.find((f) => f.tipo === 'carpeta' && f.ruta === 'apps/studio/src')
    expect(src?.tipo === 'carpeta' && src.letra).toBe('M')
  })
})

describe('selección', () => {
  const orden = ['a', 'b', 'c', 'd']
  it('clic, Ctrl+clic y Mayús+clic', () => {
    let s = seleccionar(orden, new Set(), null, 'b', {})
    expect([...s.sel]).toEqual(['b'])
    s = seleccionar(orden, s.sel, s.ancla, 'd', { ctrl: true })
    expect([...s.sel].sort()).toEqual(['b', 'd'])
    s = seleccionar(orden, s.sel, 'b', 'd', { shift: true })
    expect([...s.sel]).toEqual(['b', 'c', 'd'])
    s = seleccionar(orden, s.sel, s.ancla, 'c', { ctrl: true })
    expect([...s.sel].sort()).toEqual(['b', 'd'])
  })
  it('la acción va a la selección si la fila tocada está seleccionada (y solo del mismo grupo)', () => {
    const fs = filas(G({ indice: [c('x', 'indice')], arbol: [c('a', 'arbol'), c('b', 'arbol'), c('c', 'arbol')] }), base)
    const k = (r: string) => fs.find((f) => f.tipo === 'archivo' && f.cambio.ruta === r)!
    const sel = new Set([k('a').clave, k('c').clave, k('x').clave])
    expect(objetivo(fs, sel, k('a')).map((x) => x.ruta)).toEqual(['a', 'c'])
    expect(objetivo(fs, sel, k('b')).map((x) => x.ruta)).toEqual(['b'])
  })
})

describe('lo viejo convertido al contrato', () => {
  it('reparte los grupos, marca internos y cuenta sin ellos', () => {
    const e = desdeViejo({ repo: true, rama: 'main', ramas: ['main'], upstream: 'origin/main', remoto: 'https://x/y.git', remotos: ['origin'], adelante: 1, atras: 2, sinSubir: 1, preparados: [{ ruta: 'a.ts', letra: 'A', secreto: false }], cambios: [{ ruta: 'b.ts', letra: 'M', secreto: false }, { ruta: '.opencode/n.json', letra: 'U', secreto: false }], choques: [], archivos: [], stashes: 0, aMedias: false })
    expect(e.grupos.indice[0]).toMatchObject({ estado: 'INDEX_ADDED', letra: 'A' })
    expect(e.grupos.sinSeguir[0]).toMatchObject({ interno: true, estado: 'UNTRACKED' })
    expect(e.conteo).toBe(2)
    expect(e.internos).toBe(1)
    expect(e.upstream).toEqual({ remoto: 'origin', rama: 'main', nombre: 'origin/main' })
    expect(esInterno('opencode.json') && esInterno('.claude/x') && !esInterno('src/.claude')).toBe(true)
  })
})
