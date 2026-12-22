import { expect, it } from 'vitest'
import { EditorState } from '@uiw/react-codemirror'
import { estadoMargen, margenGit, ponerBases } from './margen-git'

const editor = (texto: string) => EditorState.create({ doc: texto, extensions: [margenGit] })

it('el margen compara con el índice al recibir las bases y pinta una marca por renglón', () => {
  let st = editor('a\nB\nc\nnuevo\n')
  expect(estadoMargen(st)!.marcas).toEqual([])
  st = st.update({ effects: ponerBases.of({ arbol: 'a\nb\nc\n', indice: null }) }).state
  const e = estadoMargen(st)!
  expect(e.marcas).toEqual([
    { tipo: 'modificado', secundaria: false, desde: 2, hasta: 2 },
    { tipo: 'agregado', secundaria: false, desde: 4, hasta: 4 },
  ])
  let n = 0
  e.margen.between(0, st.doc.length, () => void n++)
  expect(n).toBe(2)
})

it('al escribir, las marcas siguen a su renglón hasta que se recalcula', () => {
  let st = editor('a\nB\nc\n').update({ effects: ponerBases.of({ arbol: 'a\nb\nc\n', indice: null }) }).state
  st = st.update({ changes: { from: 0, insert: 'cero\n' } }).state
  const pos: number[] = []
  estadoMargen(st)!.margen.between(0, st.doc.length, (from) => void pos.push(st.doc.lineAt(from).number))
  expect(pos).toEqual([3])
})

it('sin bases (archivo sin seguir) no hay marcas', () => {
  const st = editor('x\n').update({ effects: ponerBases.of(null) }).state
  expect(estadoMargen(st)!.marcas).toEqual([])
})
