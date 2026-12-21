/**
 * Las marcas del margen, como VS Code: junto a los números de renglón, una barrita verde en lo agregado, azul en lo
 * cambiado y un triangulito rojo donde se borró algo, comparado con el último commit.
 */
import { EditorView, GutterMarker, RangeSet, StateEffect, StateField, gutter, type Text } from '@uiw/react-codemirror'
import { diferencias } from './diferencias'

export const ponerBase = StateEffect.define<string | null>()
type Tipo = 'nuevo' | 'cambiado' | 'borrado'
const DICE: Record<Tipo, string> = { nuevo: 'Agregado desde el último commit', cambiado: 'Cambiado desde el último commit', borrado: 'Aquí se borraron renglones' }
class Marca extends GutterMarker {
  constructor(readonly tipo: Tipo) {
    super()
  }
  eq(o: Marca) {
    return o.tipo === this.tipo
  }
  toDOM() {
    const e = document.createElement('div')
    e.className = `puzel-git puzel-git-${this.tipo}`
    e.title = DICE[this.tipo]
    return e
  }
}
const M = { nuevo: new Marca('nuevo'), cambiado: new Marca('cambiado'), borrado: new Marca('borrado') }

/** Qué renglón lleva qué marca. Exportada para probarla. */
export function marcasDe(base: string, ahora: string): [renglon: number, tipo: Tipo][] {
  const rs = diferencias(base, ahora)
  const total = ahora.split('\n').length
  const out: [number, Tipo][] = []
  let n = 1
  for (let i = 0; i < rs.length; ) {
    if (rs[i]!.tipo === 'igual') {
      n++
      i++
      continue
    }
    let [sale, entra] = [0, 0]
    while (i < rs.length && rs[i]!.tipo !== 'igual') rs[i++]!.tipo === 'sale' ? sale++ : entra++
    if (entra) for (let k = 0; k < entra; k++) out.push([n + k, sale ? 'cambiado' : 'nuevo'])
    else out.push([Math.min(Math.max(n, 1), total), 'borrado'])
    n += entra
  }
  return out
}
const armar = (base: string | null, doc: Text) => (base === null ? RangeSet.empty : RangeSet.of(marcasDe(base, doc.toString()).filter(([l]) => l >= 1 && l <= doc.lines).map(([l, t]) => M[t].range(doc.line(l).from)), true))
const campo = StateField.define<{ base: string | null; m: RangeSet<GutterMarker> }>({
  create: () => ({ base: null, m: RangeSet.empty }),
  update(v, tr) {
    let base = v.base
    for (const e of tr.effects) if (e.is(ponerBase)) base = e.value
    if (base === v.base && !tr.docChanged) return v
    return { base, m: armar(base, tr.state.doc) }
  },
})
export const margenGit = [
  campo,
  gutter({ class: 'puzel-git-margen', markers: (v) => v.state.field(campo).m }),
  EditorView.baseTheme({
    '.puzel-git-margen': { width: '4px', marginLeft: '2px' },
    '.puzel-git': { width: '3px', height: '100%' },
    '.puzel-git-nuevo': { backgroundColor: '#73c991' },
    '.puzel-git-cambiado': { backgroundColor: '#5a9fd6' },
    '.puzel-git-borrado': { width: '0', height: '0', borderTop: '4px solid transparent', borderBottom: '4px solid transparent', borderLeft: '5px solid #e4676b', marginTop: '-4px' },
  }),
]
