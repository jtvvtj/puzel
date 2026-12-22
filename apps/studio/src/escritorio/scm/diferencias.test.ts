import { describe, expect, it } from 'vitest'
import { Text } from '@uiw/react-codemirror'
import { Chunk } from '@codemirror/merge'
import {
  aTramo, aplicarTramos, cambioVecino, conservarRegiones, deDiferencias, escondidas, marcarPalabras, mostrarMasAbajo, mostrarMasArriba, mostrarTodo,
  pestanaDiferencias, regionesSinCambios, renglonOriginal, tituloDiferencias, vistaDiferencias, type QueDif,
} from './diferencias'

const doc = (s: string) => Text.of(s.split('\n'))
const tramos = (a: string, b: string) => Chunk.build(doc(a), doc(b)).map((c) => aTramo(c, doc(a), doc(b)))
const renglones = (n: number, f = (i: number) => `r${i}`) => Array.from({ length: n }, (_, i) => f(i + 1)).join('\n')

describe('pestañas y títulos', () => {
  it('cada diferencia tiene su pestaña y se lee de vuelta', () => {
    const casos: QueDif[] = [
      { ruta: 'src/app/page.tsx', lado: 'arbol' },
      { ruta: 'src/app/page.tsx', lado: 'indice' },
      { ruta: 'a:b.ts', lado: 'commit', ref: 'abc1234def' },
      { ruta: 'x.ts', lado: 'punto', ref: 'p:12', contraCarpeta: true },
      { ruta: 'x.ts', lado: 'stash', ref: '0' },
      { ruta: 'src/a.ts', lado: 'comparar', desde: 'abc1234def', hasta: 'HEAD' },
    ]
    for (const q of casos) expect(deDiferencias(pestanaDiferencias(q))).toEqual(q)
    // las de siempre de Cambios.tsx
    expect(deDiferencias('⇄c:src/a.ts')).toEqual({ ruta: 'src/a.ts', lado: 'arbol' })
    expect(deDiferencias('⇄p:src/a.ts')).toEqual({ ruta: 'src/a.ts', lado: 'indice' })
    expect(deDiferencias('src/a.ts')).toBeNull()
    expect(deDiferencias('⇄k:sin-ruta')).toBeNull()
  })
  it('se titulan como VS Code en español', () => {
    expect(tituloDiferencias({ ruta: 'src/app/page.tsx', lado: 'arbol' })).toBe('page.tsx (árbol de trabajo)')
    expect(tituloDiferencias({ ruta: 'src/app/page.tsx', lado: 'indice' })).toBe('page.tsx (índice)')
    expect(tituloDiferencias({ ruta: 'page.tsx', lado: 'commit', ref: '0123456789abcdef' })).toBe('page.tsx (0123456)')
    expect(tituloDiferencias({ ruta: 'page.tsx', lado: 'stash', ref: '2' })).toBe('page.tsx (stash@{2})')
    expect(tituloDiferencias({ ruta: 'a.ts', lado: 'comparar', desde: '0123456789ab', hasta: 'fedcba987654' })).toBe('a.ts (0123456) ↔ a.ts (fedcba9)')
    expect(tituloDiferencias({ ruta: 'page.tsx', lado: 'arbol' }, undefined, 'otro')).toBe('otro')
  })
})

describe('lado a lado o en línea', () => {
  it('en línea solo con poco espacio (≤ 900 px, como VS Code) o si se eligió', () => {
    expect(vistaDiferencias({ ladoALado: true, autoEnLinea: true, ancho: 1200 })).toBe('lado')
    expect(vistaDiferencias({ ladoALado: true, autoEnLinea: true, ancho: 900 })).toBe('linea')
    expect(vistaDiferencias({ ladoALado: true, autoEnLinea: false, ancho: 500 })).toBe('lado')
    expect(vistaDiferencias({ ladoALado: false, autoEnLinea: true, ancho: 2000 })).toBe('linea')
    expect(vistaDiferencias({ ladoALado: true, autoEnLinea: true, ancho: 0 })).toBe('lado')
  })
  it('los archivos de más de 5000 renglones no marcan palabra por palabra', () => {
    expect(marcarPalabras(5000, 10)).toBe(true)
    expect(marcarPalabras(10, 5001)).toBe(false)
  })
})

describe('bloques', () => {
  it('los chunks de CodeMirror se pasan a renglones del contrato', () => {
    expect(tramos('1\n2\n3', '1\nX\n3')).toEqual([{ antesDesde: 2, antesHasta: 3, despuesDesde: 2, despuesHasta: 3 }])
    expect(tramos('1\n2\n', '1\nN\n2\n')).toEqual([{ antesDesde: 2, antesHasta: 2, despuesDesde: 2, despuesHasta: 3 }])
    expect(tramos('1\nB\n2\n', '1\n2\n')).toEqual([{ antesDesde: 2, antesHasta: 3, despuesDesde: 2, despuesHasta: 2 }])
  })
  it('aplicar un bloque deja ese cambio y nada más', () => {
    const a = '1\n2\n3\n4\n5\n6\n7\n8\n9'
    const b = '1\nDOS\n3\n4\n5\n6\n7\nOCHO\n9'
    const ts = tramos(a, b)
    expect(ts).toHaveLength(2)
    expect(aplicarTramos(a, b, [ts[0]!])).toBe('1\nDOS\n3\n4\n5\n6\n7\n8\n9')
    expect(aplicarTramos(a, b, [ts[1]!])).toBe('1\n2\n3\n4\n5\n6\n7\nOCHO\n9')
    expect(aplicarTramos(a, b, ts)).toBe(b)
    const ins = tramos('1\n2', '1\nN\n2')
    expect(aplicarTramos('1\n2', '1\nN\n2', ins)).toBe('1\nN\n2')
  })
  it('los números de la izquierda en la vista en línea', () => {
    const ts = [{ antesDesde: 3, antesHasta: 5, despuesDesde: 3, despuesHasta: 4 }]
    expect([1, 2, 3, 4, 5].map((n) => renglonOriginal(ts, n))).toEqual([1, 2, null, 5, 6])
  })
  it('siguiente y anterior dan la vuelta', () => {
    expect(cambioVecino([10, 40, 80], 1, 1)).toBe(10)
    expect(cambioVecino([10, 40, 80], 40, 1)).toBe(80)
    expect(cambioVecino([10, 40, 80], 90, 1)).toBe(10)
    expect(cambioVecino([10, 40, 80], 10, -1)).toBe(80)
    expect(cambioVecino([], 1, 1)).toBeNull()
  })
})

describe('regiones sin cambios plegadas', () => {
  it('como VS Code: 3 de contexto y al menos 3 escondidas', () => {
    const a = renglones(100)
    const b = a.replace('r50', 'CINCUENTA')
    const rs = regionesSinCambios(tramos(a, b), 100, 100)
    // 1..46 escondidas (47..49 de contexto), 50 cambia, 51..53 contexto, 54..100 escondidas
    expect(rs).toEqual([{ a: 1, b: 1, n: 46, arriba: 0, abajo: 0 }, { a: 54, b: 54, n: 47, arriba: 0, abajo: 0 }])
    // entre dos cambios cercanos no se esconde nada (hacen falta 3+3+3)
    const c = a.replace('r50', 'X').replace('r58', 'Y')
    expect(regionesSinCambios(tramos(a, c), 100, 100).map((r) => r.a)).toEqual([1, 62])
    const d = a.replace('r50', 'X').replace('r59', 'Y')
    expect(regionesSinCambios(tramos(a, d), 100, 100).map((r) => [r.a, r.n])).toEqual([[1, 46], [63, 38]])
  })
  it('sin cambios no se pliega nada; con renglones agregados las dos columnas se corren', () => {
    expect(regionesSinCambios([], 30, 30)).toEqual([])
    const a = renglones(30)
    const b = a.replace('r10', 'r10\nnuevo1\nnuevo2')
    expect(regionesSinCambios(tramos(a, b), 30, 32)).toEqual([{ a: 1, b: 1, n: 7, arriba: 0, abajo: 0 }, { a: 14, b: 16, n: 17, arriba: 0, abajo: 0 }])
  })
  it('se despliega de a 20 por arriba o por abajo, o todo, y se conserva al recalcular', () => {
    const r = { a: 10, b: 12, n: 50, arriba: 0, abajo: 0 }
    expect(escondidas(r)).toEqual({ a: 10, b: 12, n: 50 })
    const r2 = mostrarMasArriba(r)
    expect(escondidas(r2)).toEqual({ a: 30, b: 32, n: 30 })
    const r3 = mostrarMasAbajo(mostrarMasAbajo(r2))
    expect(escondidas(r3).n).toBe(0)
    expect(escondidas(mostrarTodo(r)).n).toBe(0)
    expect(conservarRegiones([r2], [{ ...r, b: 15 }])).toEqual([{ ...r2, b: 15 }])
    expect(conservarRegiones([r2], [{ ...r, n: 49 }])[0]!.arriba).toBe(0)
  })
})
