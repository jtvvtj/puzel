import { describe, expect, it } from 'vitest'
import { armarMapa, decoArbol, decoDe, desdeEstadoViejo, desdeGrupos, seMuestra, type Entrada } from './decoraciones-git'
import type { Cambio } from './tipos'

const c = (ruta: string, estado: Cambio['estado'], extra: Partial<Cambio> = {}): Cambio => ({ ruta, grupo: 'arbol', letra: 'M', estado, interno: false, secreto: false, mas: 0, menos: 0, binario: false, ...extra })

describe('decoraciones de Git como VS Code (Resource en extensions/git)', () => {
  it('letra, color, tachado y propagación por estado', () => {
    expect(decoDe('MODIFIED')).toMatchObject({ letra: 'M', color: 'modified', tachado: false, propaga: true, tooltip: 'Modificado' })
    expect(decoDe('INDEX_MODIFIED')).toMatchObject({ letra: 'M', color: 'stageModified', tooltip: 'Índice modificado' })
    expect(decoDe('UNTRACKED')).toMatchObject({ letra: 'U', color: 'untracked', tooltip: 'Sin seguimiento' })
    expect(decoDe('INDEX_ADDED')).toMatchObject({ letra: 'A', color: 'added' })
    expect(decoDe('DELETED')).toMatchObject({ letra: 'D', color: 'deleted', tachado: true, propaga: false })
    expect(decoDe('INDEX_DELETED')).toMatchObject({ letra: 'D', color: 'stageDeleted', tachado: true, propaga: false })
    expect(decoDe('INDEX_RENAMED')).toMatchObject({ letra: 'R', color: 'renamed' })
    expect(decoDe('BOTH_MODIFIED')).toMatchObject({ letra: '!', color: 'conflicting', tooltip: 'Conflicto: modificado por ambos' })
    expect(decoDe('TYPE_CHANGED')).toMatchObject({ letra: 'T', color: 'modified' })
  })

  it('gana el árbol de trabajo sobre el índice, y los conflictos sobre todo', () => {
    const m = armarMapa(desdeGrupos({ indice: [c('a.ts', 'INDEX_MODIFIED'), c('b.ts', 'INDEX_ADDED')], arbol: [c('a.ts', 'MODIFIED')], merge: [c('b.ts', 'BOTH_ADDED')], sinSeguir: [c('.puzel/x', 'UNTRACKED', { interno: true })] }))
    expect(decoArbol(m, 'a.ts', false)).toMatchObject({ letra: 'M', color: 'modified' })
    expect(decoArbol(m, 'b.ts', false)).toMatchObject({ letra: '!', color: 'conflicting' })
    expect(decoArbol(m, '.puzel/x', false)).toBeNull()
  })

  it('las carpetas toman el color del primer cambio de adentro y llevan el punto; lo borrado no sube', () => {
    const m = armarMapa(desdeGrupos({ arbol: [c('src/b/z.ts', 'MODIFIED'), c('src/a.ts', 'DELETED')], sinSeguir: [c('src/b/a.ts', 'UNTRACKED')] }))
    expect(decoArbol(m, 'src', true)).toEqual({ color: 'untracked', tachado: false, burbuja: true, tooltip: 'Contiene elementos resaltados' })
    expect(decoArbol(m, 'src/a.ts', false)).toMatchObject({ letra: 'D', tachado: true })
    const solo = armarMapa(desdeGrupos({ arbol: [c('lib/x.ts', 'DELETED')] }))
    expect(decoArbol(solo, 'lib', true)).toBeNull()
    expect(decoArbol(m, 'otra', true)).toBeNull()
  })

  it('lo ignorado va en gris, sin letra, y también lo de adentro', () => {
    const m = armarMapa([], ['node_modules/', 'error.log'])
    expect(decoArbol(m, 'node_modules', true)).toMatchObject({ color: 'ignored', burbuja: false, tooltip: 'Omitido' })
    expect(decoArbol(m, 'node_modules/react/index.js', false)).toMatchObject({ color: 'ignored' })
    expect(decoArbol(m, 'error.log', false)?.letra).toBeUndefined()
    expect(decoArbol(m, 'src/a.ts', false)).toBeNull()
  })

  it('entiende el estado de antes (preparados, cambios, choques)', () => {
    const xs: Entrada[] = desdeEstadoViejo({ preparados: [{ ruta: 'a', letra: 'M' }, { ruta: 'n', letra: 'R', antes: 'v' }], cambios: [{ ruta: 'u', letra: 'U' }, { ruta: 'd', letra: 'D' }], choques: [{ ruta: 'c' }] })
    expect(xs.map((x) => [x.ruta, x.estado, x.grupo])).toEqual([['a', 'INDEX_MODIFIED', 'indice'], ['n', 'INDEX_RENAMED', 'indice'], ['u', 'UNTRACKED', 'sinSeguir'], ['d', 'DELETED', 'arbol'], ['c', 'BOTH_MODIFIED', 'merge']])
    expect(decoArbol(armarMapa(xs), 'v', false)).toMatchObject({ letra: 'R' })
  })

  it('el Explorador no muestra .git (files.exclude de VS Code)', () => {
    expect(['.git', 'src/.git', '.DS_Store', 'Thumbs.db', '.hg', '.svn'].some(seMuestra)).toBe(false)
    expect(['.github', '.gitignore', 'src/git.ts'].every(seMuestra)).toBe(true)
  })
})
