/**
 * Las piezas de CodeMirror del editor de diferencias, copiadas del de VS Code (src/vs/editor/browser/widget/diffEditor):
 * números de renglón (dos columnas en la vista en línea), los signos + y −, el fondo del margen en lo cambiado, el relleno
 * diagonal en los huecos, las regiones sin cambios plegadas («N líneas ocultas», style.css → .diff-hidden-lines) y el
 * canal de 35 px con los botones de cada bloque (features/gutterFeature.ts → DiffToolBar).
 */
import {
  BlockType, Decoration, EditorView, Facet, GutterMarker, RangeSet, StateEffect, StateField, ViewPlugin, WidgetType, gutter, gutterLineClass, gutterWidgetClass,
  type BlockInfo, type DecorationSet, type EditorState, type Extension, type Range, type ViewUpdate,
} from '@uiw/react-codemirror'
import { getChunks, getOriginalDoc, type Chunk } from '@codemirror/merge'
import { aTramo, escondidas, renglonOriginal, type Region, type Tramo } from './diferencias'

/** «a»: la izquierda del lado a lado; «b»: la derecha; «unico»: la vista en línea. */
export type LadoVisor = 'a' | 'b' | 'unico'
export interface AccionBloque { id: string; icono: string; titulo: string }
export interface ControlVisor {
  lado: LadoVisor
  texto: (clave: string, v?: Record<string, string | number>) => string
  /** qué hacer en una región plegada: `n` renglones más arriba/abajo, todo, o volver a plegarla */
  region: (i: number, que: 'arriba' | 'abajo' | 'todo' | 'plegar', n?: number) => void
  /** los botones del canal (vacío: no hay canal) */
  acciones: AccionBloque[]
  alBloque: (accion: string, chunk: Chunk, view: EditorView) => void
}
export const control = Facet.define<ControlVisor, ControlVisor | null>({ combine: (v) => v[0] ?? null })
/** false en archivos grandes: no se marcan las palabras ni los renglones enteros */
export const conPalabras = Facet.define<boolean, boolean>({ combine: (v) => v[0] ?? true })

const ladoDe = (s: EditorState): LadoVisor => s.facet(control)?.lado ?? 'unico'
const chunksDe = (s: EditorState) => getChunks(s)?.chunks ?? []
const enA = (s: EditorState) => ladoDe(s) === 'a'
/** Los renglones cambiados de este lado, por chunk: [desde, hasta) 1-based. */
function renglonesCambiados(s: EditorState): [number, number][] {
  const a = enA(s)
  const d = s.doc
  return chunksDe(s).flatMap((c): [number, number][] => {
    const [from, to] = a ? [c.fromA, c.toA] : [c.fromB, c.toB]
    if (to <= from) return []
    return [[d.lineAt(Math.min(from, d.length)).number, d.lineAt(Math.min(to - 1, d.length)).number + 1]]
  })
}
const tramosCache = new WeakMap<readonly Chunk[], Tramo[]>()
/** En la vista en línea: los tramos en renglones de los dos lados (para la columna de números de la izquierda). */
function tramosUnicos(s: EditorState): Tramo[] {
  const cs = chunksDe(s)
  let t = tramosCache.get(cs)
  if (!t) {
    const o = getOriginalDoc(s)
    t = cs.map((c) => aTramo(c, o, s.doc))
    tramosCache.set(cs, t)
  }
  return t
}
/** Si el bloque de la vista en línea es el de lo borrado de un chunk: ese chunk. */
function chunkBorrado(s: EditorState, block: BlockInfo, w: WidgetType): Chunk | null {
  if (w instanceof Oculto || ladoDe(s) !== 'unico') return null
  return chunksDe(s).find((c) => c.fromB === block.from && c.fromA < c.toA) ?? null
}
const cambiaron = (u: ViewUpdate) => u.docChanged || chunksDe(u.state) !== chunksDe(u.startState) || u.state.field(plegado, false) !== u.startState.field(plegado, false)

// ── Regiones sin cambios plegadas ──────────────────────────────────────────────────────────────────────────────────
export const ponerRegiones = StateEffect.define<Region[]>()
interface Plegado { deco: DecorationSet; plegables: Map<number, number> }
const sinCambio = Decoration.line({ class: 'vs-sincambio' })
/** La franja de 24 px de VS Code: arriba y abajo se arrastra o se hace clic para ver más; doble clic, todo. */
class Oculto extends WidgetType {
  constructor(readonly i: number, readonly n: number, readonly arriba: boolean, readonly abajo: boolean) {
    super()
  }
  eq(o: Oculto) {
    return o.i === this.i && o.n === this.n && o.arriba === this.arriba && o.abajo === this.abajo
  }
  get estimatedHeight() {
    return 24
  }
  ignoreEvent() {
    return true
  }
  toDOM(view: EditorView) {
    const c = view.state.facet(control)
    const t = c?.texto ?? ((k: string) => k)
    const raiz = document.createElement('div')
    raiz.className = 'vs-oculto'
    const centro = raiz.appendChild(document.createElement('div'))
    centro.className = 'vs-oculto-centro'
    const span = centro.appendChild(document.createElement('span'))
    span.textContent = t('pantalla-diferencias.oculto.lineas', { n: this.n })
    span.title = t('pantalla-diferencias.oculto.doble_clic')
    span.addEventListener('dblclick', (e) => (e.button === 0 && (e.preventDefault(), c?.region(this.i, 'todo'))))
    const borde = (cual: 'arriba' | 'abajo') => {
      const b = raiz.appendChild(document.createElement('div'))
      b.className = `vs-oculto-${cual}`
      b.title = t(`pantalla-diferencias.oculto.${cual}`)
      b.setAttribute('role', 'button')
      b.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return
        e.preventDefault()
        const y0 = e.clientY
        const alto = view.defaultLineHeight || 20
        let movio = false
        b.classList.add('arrastrando')
        const mover = (m: MouseEvent) => void (Math.abs(m.clientY - y0) > 2 && (movio = true))
        const soltar = (m: MouseEvent) => {
          window.removeEventListener('mousemove', mover)
          window.removeEventListener('mouseup', soltar)
          b.classList.remove('arrastrando')
          const k = Math.round((m.clientY - y0) / alto) * (cual === 'arriba' ? 1 : -1)
          if (!movio) c?.region(this.i, cual)
          else if (k > 0) c?.region(this.i, cual, k)
        }
        window.addEventListener('mousemove', mover)
        window.addEventListener('mouseup', soltar)
      })
    }
    if (this.arriba) borde('arriba')
    if (this.abajo) borde('abajo')
    return raiz
  }
}
function armarPlegado(s: EditorState, rs: readonly Region[]): Plegado {
  const a = enA(s)
  const d = s.doc
  const out: Range<Decoration>[] = []
  const plegables = new Map<number, number>()
  rs.forEach((r, i) => {
    const base = a ? r.a : r.b
    if (base < 1 || base + r.n - 1 > d.lines) return
    const h = escondidas(r)
    const desde = a ? h.a : h.b
    for (let l = base; l < base + r.n; l++) if (l < desde || l >= desde + h.n) out.push(sinCambio.range(d.line(l).from))
    if (h.n > 0) out.push(Decoration.replace({ widget: new Oculto(i, h.n, desde > 1, desde + h.n - 1 < d.lines), block: true }).range(d.line(desde).from, d.line(desde + h.n - 1).to))
    else plegables.set(base, i)
  })
  return { deco: Decoration.set(out, true), plegables }
}
export const plegado = StateField.define<Plegado>({
  create: () => ({ deco: Decoration.none, plegables: new Map() }),
  update(v, tr) {
    for (const e of tr.effects) if (e.is(ponerRegiones)) return armarPlegado(tr.state, e.value)
    return tr.docChanged ? { deco: v.deco.map(tr.changes), plegables: new Map() } : v
  },
  provide: (f) => EditorView.decorations.from(f, (v) => v.deco),
})

// ── Renglones enteros agregados o borrados (VS Code: char-insert de punta a punta, además del fondo del renglón) ─────
const entera = Decoration.line({ class: 'vs-entera' })
function armarEnteras(s: EditorState): DecorationSet {
  if (!s.facet(conPalabras)) return Decoration.none
  const a = enA(s)
  const d = s.doc
  const out: Range<Decoration>[] = []
  for (const c of chunksDe(s)) {
    const [from, to] = a ? [c.fromA, c.toA] : [c.fromB, c.toB]
    if (to <= from) continue
    // solo hay algo en un lado: VS Code pinta los renglones enteros (diffWholeLineAdd/DeleteDecoration)
    const unLado = c.fromA >= c.toA || c.fromB >= c.toB
    const cambios = c.changes.map((x) => (a ? [from + x.fromA, from + x.toA] : [from + x.fromB, from + x.toB]) as [number, number])
    for (let l = d.lineAt(Math.min(from, d.length)).number; l <= d.lines; l++) {
      const ln = d.line(l)
      if (ln.from >= to) break
      if (unLado || cambios.some(([x, y]) => x <= ln.from && y >= Math.min(ln.to + 1, d.length) && (y > ln.from || ln.to > ln.from))) out.push(entera.range(ln.from))
    }
  }
  return Decoration.set(out, true)
}
const enteras = StateField.define<DecorationSet>({
  create: (s) => armarEnteras(s),
  update: (v, tr) => (tr.docChanged || chunksDe(tr.state) !== chunksDe(tr.startState) ? armarEnteras(tr.state) : v),
  provide: (f) => EditorView.decorations.from(f),
})
/** En la vista en línea lo borrado lo dibuja @codemirror/merge: se marcan ahí los renglones borrados enteros. */
const borradasEnteras = ViewPlugin.fromClass(class {
  constructor(view: EditorView) {
    this.marcar(view)
  }
  update(u: ViewUpdate) {
    if (u.docChanged || u.viewportChanged || chunksDe(u.state) !== chunksDe(u.startState)) this.marcar(u.view)
  }
  marcar(view: EditorView) {
    if (!view.state.facet(conPalabras)) return
    requestAnimationFrame(() => {
      for (const ln of view.dom.querySelectorAll<HTMLElement>('.cm-deletedChunk .cm-deletedLine')) {
        const del = ln.firstElementChild
        const nodos = del ? [...del.childNodes] : []
        const toda = nodos.length > 0 && nodos.every((n) => n instanceof HTMLElement && (n.tagName === 'BR' || n.classList.contains('cm-deletedText')))
        ln.classList.toggle('vs-entera', toda)
      }
    })
  }
})

// ── Margen: fondo de lo cambiado ────────────────────────────────────────────────────────────────────────────────────
class Clase extends GutterMarker {
  constructor(readonly elementClass: string) {
    super()
  }
  eq(o: Clase) {
    return o.elementClass === this.elementClass
  }
}
const claseSale = new Clase('vs-g-sale')
const claseEntra = new Clase('vs-g-entra')
const claseOculto = new Clase('vs-g-oculto')
const claseSinCambio = new Clase('vs-g-sincambio')
const margenCampo = StateField.define<RangeSet<GutterMarker>>({
  create: (s) => armarMargen(s),
  update: (v, tr) => (tr.docChanged || chunksDe(tr.state) !== chunksDe(tr.startState) ? armarMargen(tr.state) : v),
  provide: (f) => gutterLineClass.from(f),
})
function armarMargen(s: EditorState): RangeSet<GutterMarker> {
  const m = enA(s) ? claseSale : claseEntra
  const out: Range<GutterMarker>[] = []
  for (const [x, y] of renglonesCambiados(s)) for (let l = x; l < y; l++) out.push(m.range(s.doc.line(l).from))
  return RangeSet.of(out, true)
}
const margenWidgets = gutterWidgetClass.of((view, w, block) => (w instanceof Oculto ? claseOculto : chunkBorrado(view.state, block, w) ? claseSale : null))

// ── Números de renglón ──────────────────────────────────────────────────────────────────────────────────────────────
class Numero extends GutterMarker {
  constructor(readonly n: string, readonly activo = false) {
    super()
  }
  eq(o: Numero) {
    return o.n === this.n && o.activo === this.activo
  }
  toDOM() {
    const d = document.createElement('div')
    d.textContent = this.n
    if (this.activo) d.className = 'vs-num-activo'
    return d
  }
}
/** Una pila de renglones dentro de un bloque (lo borrado en la vista en línea): números o signos. */
class Pila extends GutterMarker {
  constructor(readonly filas: string[], readonly alto: number, readonly clase: string) {
    super()
  }
  eq(o: Pila) {
    return o.filas.join() === this.filas.join() && o.alto === this.alto && o.clase === this.clase
  }
  toDOM() {
    const d = document.createElement('div')
    for (const f of this.filas) {
      const x = d.appendChild(document.createElement('div'))
      x.style.height = `${this.alto}px`
      if (this.clase) x.className = `${this.clase}${f}`
      else x.textContent = f
    }
    return d
  }
}
/** El ícono «desplegar» de VS Code ($(unfold)) en el margen, sobre la franja de lo oculto. */
class Desplegar extends GutterMarker {
  constructor(readonly i: number) {
    super()
  }
  eq(o: Desplegar) {
    return o.i === this.i
  }
  toDOM(view: EditorView) {
    const c = view.state.facet(control)
    const b = document.createElement('a')
    b.className = 'codicon codicon-unfold vs-desplegar'
    b.setAttribute('role', 'button')
    const t = c?.texto('pantalla-diferencias.oculto.mostrar') ?? ''
    b.title = t
    b.setAttribute('aria-label', t)
    b.addEventListener('mousedown', (e) => (e.preventDefault(), e.stopPropagation(), c?.region(this.i, 'todo')))
    return b
  }
}
function numeros(cual: 'propio' | 'original'): Extension {
  return gutter({
    class: `vs-numeros vs-numeros-${cual}`,
    lineMarker(view, line) {
      const s = view.state
      const n = s.doc.lineAt(line.from).number
      if (cual === 'original') {
        const o = renglonOriginal(tramosUnicos(s), n)
        return o === null ? null : new Numero(String(o))
      }
      return new Numero(String(n), s.doc.lineAt(s.selection.main.head).number === n)
    },
    widgetMarker(view, w, block) {
      if (w instanceof Oculto) return cual === 'propio' ? new Desplegar(w.i) : null
      if (cual !== 'original') return null
      const c = chunkBorrado(view.state, block, w)
      if (!c) return null
      const o = getOriginalDoc(view.state)
      const desde = o.lineAt(c.fromA).number
      const hasta = o.lineAt(Math.min(c.toA - 1, o.length)).number
      return new Pila(Array.from({ length: hasta - desde + 1 }, (_, i) => String(desde + i)), view.defaultLineHeight, '')
    },
    lineMarkerChange: (u) => cambiaron(u) || u.selectionSet,
    initialSpacer: (view) => new Numero(String(Math.max(99, cual === 'original' ? getOriginalDoc(view.state).lines : view.state.doc.lines))),
    updateSpacer: (sp, u) => {
      const n = String(Math.max(99, cual === 'original' ? getOriginalDoc(u.state).lines : u.state.doc.lines))
      return (sp as Numero).n.length === n.length ? sp : new Numero(n)
    },
  })
}

// ── Signos + y − (renderIndicators) y el ícono para volver a plegar una región desplegada entera ───────────────────
class Signo extends GutterMarker {
  constructor(readonly mas: boolean) {
    super()
  }
  eq(o: Signo) {
    return o.mas === this.mas
  }
  toDOM() {
    const d = document.createElement('div')
    d.className = `codicon codicon-${this.mas ? 'add' : 'remove'} vs-signo`
    return d
  }
}
class Plegar extends GutterMarker {
  constructor(readonly i: number) {
    super()
  }
  eq(o: Plegar) {
    return o.i === this.i
  }
  toDOM(view: EditorView) {
    const c = view.state.facet(control)
    const b = document.createElement('div')
    b.className = 'codicon codicon-fold vs-plegar'
    b.setAttribute('role', 'button')
    const t = c?.texto('pantalla-diferencias.oculto.plegar') ?? ''
    b.title = t
    b.setAttribute('aria-label', t)
    b.addEventListener('mousedown', (e) => (e.preventDefault(), e.stopPropagation(), c?.region(this.i, 'plegar')))
    return b
  }
}
const mas = new Signo(true)
const menos = new Signo(false)
const indicadores = gutter({
  class: 'vs-signos',
  lineMarker(view, line) {
    const s = view.state
    const n = s.doc.lineAt(line.from).number
    const i = s.field(plegado, false)?.plegables.get(n)
    if (i !== undefined) return new Plegar(i)
    return renglonesCambiados(s).some(([x, y]) => n >= x && n < y) ? (enA(s) ? menos : mas) : null
  },
  widgetMarker(view, w, block) {
    const c = chunkBorrado(view.state, block, w)
    if (!c) return null
    const o = getOriginalDoc(view.state)
    const n = o.lineAt(Math.min(c.toA - 1, o.length)).number - o.lineAt(c.fromA).number + 1
    return new Pila(Array.from({ length: n }, () => 'remove'), view.defaultLineHeight, 'codicon vs-signo codicon-')
  },
  lineMarkerChange: cambiaron,
  initialSpacer: () => mas,
})

// ── El canal de 35 px con los botones de cada bloque ────────────────────────────────────────────────────────────────
class Espacio extends GutterMarker {
  toDOM() {
    const d = document.createElement('div')
    d.style.width = '35px'
    return d
  }
}
const canalGutter = gutter({ class: 'vs-canal', initialSpacer: () => new Espacio() })
interface Geo { i: number; top: number; alto: number; siempre: boolean }
const canalPlugin = ViewPlugin.fromClass(class {
  capa: HTMLDivElement
  constructor(readonly view: EditorView) {
    this.capa = document.createElement('div')
    this.capa.className = 'vs-canal-capa'
    this.programar()
  }
  update(u: ViewUpdate) {
    if (u.docChanged || u.geometryChanged || u.viewportChanged || u.selectionSet || u.heightChanged || chunksDe(u.state) !== chunksDe(u.startState)) this.programar()
  }
  programar() {
    this.view.requestMeasure({
      key: this,
      read: (view) => {
        const g = view.dom.querySelector<HTMLElement>('.cm-gutters')
        const col = view.dom.querySelector<HTMLElement>('.vs-canal')
        if (!g || !col) return null
        const off = view.documentTop - g.getBoundingClientRect().top
        const { from, to } = view.viewport
        const len = view.state.doc.length
        const cabeza = view.state.selection.main.head
        const geo: Geo[] = []
        chunksDe(view.state).forEach((c, i) => {
          if (c.endB < from || c.fromB > to) return
          const blk = view.lineBlockAt(Math.min(c.fromB, len))
          const top = blk.top
          let bottom: number
          const partes = Array.isArray(blk.type) ? (blk.type as BlockInfo[]) : null
          if (c.toB > c.fromB) {
            bottom = view.lineBlockAt(Math.min(c.endB, len)).bottom
            const sig = c.toB <= len ? view.lineBlockAt(c.toB) : null
            const p = sig && sig.from >= c.toB && Array.isArray(sig.type) ? (sig.type as BlockInfo[])[0] : null
            if (p && p.type === BlockType.WidgetBefore) bottom = p.bottom
          } else bottom = partes?.[0] && partes[0].type === BlockType.WidgetBefore ? partes[0].bottom : top + view.defaultLineHeight
          geo.push({ i, top: top + off, alto: Math.max(20, bottom - top), siempre: cabeza >= c.fromB && cabeza <= c.endB })
        })
        return { geo, left: col.offsetLeft, alto: view.contentHeight, g }
      },
      write: (m, view) => {
        if (!m) return
        const c = view.state.facet(control)
        if (this.capa.parentNode !== m.g) m.g.appendChild(this.capa)
        this.capa.style.left = `${m.left}px`
        this.capa.style.height = `${m.alto}px`
        this.capa.replaceChildren(
          ...m.geo.map((x) => {
            const item = document.createElement('div')
            item.className = `vs-item${x.siempre ? ' siempre' : ''}`
            item.style.top = `${x.top}px`
            item.style.height = `${x.alto}px`
            item.appendChild(document.createElement('div')).className = 'vs-item-fondo'
            const bs = item.appendChild(document.createElement('div'))
            bs.className = 'vs-item-botones'
            bs.setAttribute('role', 'toolbar')
            for (const a of c?.acciones ?? []) {
              const b = bs.appendChild(document.createElement('button'))
              b.type = 'button'
              b.className = `codicon codicon-${a.icono}`
              b.title = a.titulo
              b.setAttribute('aria-label', a.titulo)
              b.dataset.accion = a.id
              b.addEventListener('mousedown', (e) => e.preventDefault())
              b.addEventListener('click', (e) => {
                e.preventDefault()
                const ch = chunksDe(view.state)[x.i]
                if (ch) c?.alBloque(a.id, ch, view)
              })
            }
            return item
          }),
        )
      },
    })
  }
  destroy() {
    this.capa.remove()
  }
})

/** Todo lo de un lado del visor. `canal`: los botones por bloque (solo la derecha o la vista en línea). */
export function piezasVisor(x: { lado: LadoVisor; canal: boolean }): Extension[] {
  return [
    x.canal ? [canalGutter, canalPlugin] : [],
    x.lado === 'unico' ? numeros('original') : [],
    numeros('propio'),
    indicadores,
    margenCampo,
    margenWidgets,
    plegado,
    enteras,
    x.lado === 'unico' ? borradasEnteras : [],
  ]
}

/** Lo del editor de diferencias en línea que va dentro del peek del margen (sin signos ni canal: `renderIndicators: false`, `renderGutterMenu: false`). */
export const piezasPeek: Extension[] = [numeros('original'), numeros('propio'), margenCampo, margenWidgets, enteras, borradasEnteras]

/** Las reglas que pisan los colores de @codemirror/merge por los de VS Code (los valores vienen de variables CSS). */
export const temaVisor = EditorView.theme({
  '&.cm-merge-a .cm-changedLine': { backgroundColor: 'var(--vs-del-linea)' },
  '&.cm-merge-b .cm-changedLine': { backgroundColor: 'var(--vs-ins-linea)' },
  '&.cm-merge-a .cm-changedText': { background: 'var(--vs-del-texto)' },
  '&.cm-merge-b .cm-changedText': { background: 'var(--vs-ins-texto)' },
  '&.cm-merge-a .vs-entera': { backgroundImage: 'linear-gradient(var(--vs-del-texto), var(--vs-del-texto))' },
  '&.cm-merge-b .vs-entera': { backgroundImage: 'linear-gradient(var(--vs-ins-texto), var(--vs-ins-texto))' },
  '.vs-entera .cm-changedText, .vs-entera .cm-deletedText': { background: 'none' },
  '.cm-deletedChunk': { backgroundColor: 'transparent', paddingLeft: '0' },
  '.cm-deletedChunk .cm-deletedLine': { backgroundColor: 'var(--vs-del-linea)', padding: '0 2px 0 6px' },
  '.cm-deletedChunk .cm-deletedLine.vs-entera': { backgroundImage: 'linear-gradient(var(--vs-del-texto), var(--vs-del-texto))' },
  '.cm-deletedChunk .cm-deletedText': { background: 'var(--vs-del-texto)' },
  '.cm-deletedChunk .vs-entera .cm-deletedText': { background: 'none' },
  '.cm-mergeSpacer': {
    backgroundImage: 'linear-gradient(-45deg, var(--vs-diagonal) 12.5%, #0000 12.5%, #0000 50%, var(--vs-diagonal) 50%, var(--vs-diagonal) 62.5%, #0000 62.5%, #0000 100%)',
    backgroundSize: '8px 8px',
  },
  '.vs-sincambio': { backgroundColor: 'var(--vs-sincambio)' },
  '.cm-gutters': { backgroundColor: 'var(--vs-fondo)' },
  '.cm-gutterElement.vs-g-sale': { backgroundColor: 'var(--vs-del-linea)' },
  '.cm-gutterElement.vs-g-entra': { backgroundColor: 'var(--vs-ins-linea)' },
  '.vs-canal .cm-gutterElement': { background: 'none !important', boxShadow: 'none !important' },
  '.cm-gutterElement.vs-g-oculto': {
    backgroundColor: 'var(--vs-oculto-fondo)',
    boxShadow: 'inset 0 -5px 5px -7px var(--vs-oculto-sombra), inset 0 5px 5px -7px var(--vs-oculto-sombra)',
  },
  '.vs-numeros .cm-gutterElement': { color: 'var(--vs-num)', padding: '0 0 0 12px', minWidth: '28px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
  '.vs-numeros-original .cm-gutterElement': { paddingLeft: '8px' },
  '.vs-num-activo': { color: 'var(--vs-num-activo)' },
  '.vs-signos .cm-gutterElement': { width: '22px', display: 'flex', flexDirection: 'column', alignItems: 'center' },
  '.vs-signo': { fontSize: '11px !important', display: 'flex !important', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'color-mix(in srgb, var(--vs-texto) 70%, transparent)' },
  '.vs-plegar': { fontSize: '14px !important', display: 'flex !important', alignItems: 'center', height: '100%', cursor: 'pointer', color: 'var(--vs-num)' },
  '.vs-plegar:hover': { color: 'var(--vs-texto)' },
  '.vs-desplegar': {
    display: 'flex !important', alignItems: 'center', justifyContent: 'flex-end', height: '24px', cursor: 'pointer', color: 'var(--vs-oculto-texto)', fontSize: '16px !important',
  },
  '.vs-desplegar:hover': { color: 'var(--vs-enlace)' },
  '.vs-oculto': {
    position: 'relative', height: '24px', boxSizing: 'border-box', backgroundColor: 'var(--vs-oculto-fondo)', color: 'var(--vs-oculto-texto)',
    boxShadow: 'inset 0 -5px 5px -7px var(--vs-oculto-sombra), inset 0 5px 5px -7px var(--vs-oculto-sombra)', fontFamily: 'var(--vs-fuente-ui)', fontSize: '13px', lineHeight: '24px',
  },
  '.vs-oculto-centro': { paddingLeft: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', userSelect: 'none' },
  '.vs-oculto-arriba, .vs-oculto-abajo': { position: 'absolute', left: '0', right: '0', height: '4px', zIndex: '1', transition: 'background-color 0.1s ease-out' },
  '.vs-oculto-arriba': { top: '-2px', cursor: 'n-resize' },
  '.vs-oculto-abajo': { bottom: '-2px', cursor: 's-resize' },
  '.vs-oculto-arriba:hover, .vs-oculto-abajo:hover, .vs-oculto-arriba.arrastrando, .vs-oculto-abajo.arrastrando': { backgroundColor: 'var(--vs-foco)' },
  '.vs-canal': { width: '35px' },
  '.vs-canal-capa': { position: 'absolute', top: '0', width: '35px', zIndex: '3' },
  '.vs-item': { position: 'absolute', left: '0', width: '34px', opacity: '0', transition: 'opacity 0.7s' },
  '.vs-item.siempre': { opacity: '1', transition: 'none' },
  '.vs-canal-capa:hover .vs-item': { opacity: '1', transition: 'opacity 0.1s ease-in-out' },
  '.vs-item-fondo': { position: 'absolute', height: '100%', left: '50%', width: '1px', borderLeft: '2px solid var(--vs-separador)' },
  '.vs-item-botones': {
    position: 'absolute', left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', borderRadius: '4px', backgroundColor: 'var(--vs-item-fondo)', lineHeight: '1',
  },
  '.vs-item-botones button': {
    padding: '1px 2px', margin: '0', border: 'none', borderRadius: '4px', background: 'none', cursor: 'pointer', color: 'var(--vs-item-glifo)', fontSize: '16px !important',
  },
  '.vs-item-botones button:hover': { backgroundColor: 'var(--vs-toolbar-hover)' },
  '.vs-item-botones button:focus-visible': { outline: '1px solid var(--vs-foco)', outlineOffset: '-1px' },
})
