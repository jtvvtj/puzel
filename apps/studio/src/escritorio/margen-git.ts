/**
 * El margen del editor igual al de VS Code («Quick Diff» / dirty diff): junto a los números de renglón, una barra de
 * 3 px verde en lo agregado, azul en lo cambiado y un triangulito rojo entre renglones donde se borró algo, comparando
 * con lo almacenado provisionalmente (el índice; si no hay nada almacenado, es el último commit) y, más tenue, con el
 * último commit lo que ya está almacenado. Se actualiza al escribir (200 ms después, como VS Code).
 *
 * Un clic en una marca abre debajo el «peek» del cambio: lo de antes en rojo y lo nuevo en verde, con «Almacenar cambio
 * provisionalmente», «Revertir el cambio», anterior/siguiente y cerrar. Las mismas marcas van en la barra de
 * desplazamiento (overview ruler). Atajos de VS Code: Alt+F3 / Shift+Alt+F3 (mostrar el cambio siguiente / anterior),
 * Alt+F5 / Shift+Alt+F5 (ir al cambio siguiente / anterior) y Esc (cerrar).
 *
 * Copiado de VS Code (MIT): src/vs/workbench/contrib/scm/browser/quickDiffDecorator.ts, quickDiffWidget.ts,
 * media/dirtydiffDecorator.css, src/vs/editor/contrib/peekView y zoneWidget, y
 * src/vs/editor/browser/viewParts/overviewRuler/decorationsOverviewRuler.ts. La lógica está en ./scm/quick-diff.ts.
 */
import {
  Decoration,
  EditorState,
  EditorView,
  Facet,
  GutterMarker,
  RangeSet,
  StateEffect,
  StateField,
  ViewPlugin,
  WidgetType,
  gutter,
  keymap,
  type DecorationSet,
  type Extension,
  type ViewUpdate,
} from '@uiw/react-codemirror'
import { unifiedMergeView } from '@codemirror/merge'
import '@vscode/codicons/dist/codicon.css'
import { t } from '@/lib/idioma'
import * as Q from './scm/quick-diff'
import { piezasPeek } from './scm/visor-cm'
import { coloresScm, variablesCss, type ColoresScm } from './scm/colores'

/** Lo que el editor le da al margen: el nombre del archivo, el tema, cómo pintar el código del peek y las acciones. */
export interface ConfigMargen {
  nombre: string
  oscuro: boolean
  /** lenguaje y colores del código, para el editor de adentro del peek */
  internas: Extension[]
  /** «Almacenar cambio provisionalmente» de ese bloque (lado árbol: índice ↔ lo que se ve). Si falla, tira el error. */
  almacenar?: (m: Q.Mapeo) => Promise<void>
  /** guarda el archivo (después de «Revertir el cambio», como VS Code) */
  guardar?: () => void
}
export const configMargen = Facet.define<ConfigMargen, ConfigMargen | null>({ combine: (v) => v[0] ?? null })

/** Los textos contra los que se compara (null = este archivo no tiene marcas: sin seguir, sin Git…). */
export const ponerBases = StateEffect.define<Q.Bases | null>()
const ponerModelo = StateEffect.define<Q.ModeloQD>()
const abrirPeek = StateEffect.define<number>()
const cerrarPeek = StateEffect.define<null>()

interface Estado {
  bases: Q.Bases | null
  modelo: Q.ModeloQD
  marcas: Q.Marca[]
  margen: RangeSet<GutterMarker>
  peek: { indice: number; fuente: Q.Fuente } | null
  deco: DecorationSet
}

class Marca extends GutterMarker {
  constructor(readonly tipo: Q.Tipo, readonly secundaria: boolean, readonly arriba: boolean) {
    super()
  }
  eq(o: Marca) {
    return o.tipo === this.tipo && o.secundaria === this.secundaria && o.arriba === this.arriba
  }
  toDOM() {
    const e = document.createElement('div')
    e.className = `dirty-diff-glyph dirty-diff-${this.tipo === 'agregado' ? 'added' : this.tipo === 'modificado' ? 'modified' : 'deleted'} ${this.secundaria ? 'secondary' : 'primary'}${this.arriba ? ' top' : ''}`
    e.title = `${t(this.tipo === 'agregado' ? 'pantalla-margen-git.marca.agregadas' : this.tipo === 'modificado' ? 'pantalla-margen-git.marca.cambiadas' : 'pantalla-margen-git.marca.quitadas')}\n${t('pantalla-margen-git.marca.ayuda')}`
    return e
  }
}
const marcadores = new Map<string, Marca>()
const marcador = (m: Q.Marca) => {
  const k = `${m.tipo}${m.secundaria}${!!m.arriba}`
  if (!marcadores.has(k)) marcadores.set(k, new Marca(m.tipo, m.secundaria, !!m.arriba))
  return marcadores.get(k)!
}
function armarMargen(marcas: Q.Marca[], st: EditorState): RangeSet<GutterMarker> {
  const doc = st.doc
  const rs = marcas.flatMap((m) => {
    const out = []
    for (let l = m.desde; l <= m.hasta; l++) if (l >= 1 && l <= doc.lines) out.push(marcador(m).range(doc.line(l).from))
    return out
  })
  return RangeSet.of(rs, true)
}

const iguales = (a: Q.Bases | null, b: Q.Bases | null) => a === b || (!!a && !!b && a.arbol === b.arbol && a.indice === b.indice)
const mismoModelo = (a: Q.ModeloQD, b: Q.ModeloQD) => a.cambios.length === b.cambios.length && a.cambios.every((c, i) => c.fuente === b.cambios[i]!.fuente && JSON.stringify(c.mapeo) === JSON.stringify(b.cambios[i]!.mapeo))

const campo = StateField.define<Estado>({
  create: () => ({ bases: null, modelo: Q.MODELO_VACIO, marcas: [], margen: RangeSet.empty, peek: null, deco: Decoration.none }),
  update(v, tr) {
    let { bases, modelo, peek } = v
    let nuevo = false
    let movido = false
    for (const e of tr.effects) {
      if (e.is(ponerBases) && !iguales(e.value, bases)) {
        bases = e.value
        modelo = Q.armarModelo(tr.state.doc.toString(), bases)
        nuevo = true
      } else if (e.is(ponerModelo)) {
        if (!mismoModelo(e.value, modelo)) nuevo = true
        modelo = e.value
      } else if (e.is(abrirPeek) && modelo.cambios[e.value]) {
        peek = { indice: e.value, fuente: modelo.cambios[e.value]!.fuente }
        movido = true
      } else if (e.is(cerrarPeek)) {
        peek = null
        movido = true
      }
    }
    // el modelo cambió con el peek abierto (onDidModelChange): se queda en el cambio más cercano, o se cierra si no hay
    if (nuevo && peek && !movido) {
      const antes = v.modelo.cambios[peek.indice]
      const lista = modelo.porFuente.get(peek.fuente)
      if (!modelo.cambios.length || !lista?.length) peek = null
      else {
        const i = Q.siguienteCercano(modelo, antes ? antes.cambio.mInicio : 1, true, peek.fuente)
        peek = { indice: i, fuente: modelo.cambios[i]!.fuente }
      }
      movido = true
    }
    const marcas = nuevo ? Q.marcasDe(modelo) : v.marcas
    const margen = nuevo ? armarMargen(marcas, tr.state) : tr.docChanged ? v.margen.map(tr.changes) : v.margen
    const deco = movido || nuevo ? armarPeek(modelo, peek, bases, tr.state) : tr.docChanged ? v.deco.map(tr.changes) : v.deco
    if (!nuevo && !movido && !tr.docChanged && bases === v.bases && modelo === v.modelo) return v
    return { bases, modelo, marcas, margen, peek, deco }
  },
  provide: (f) => EditorView.decorations.from(f, (e) => e.deco),
})

function armarPeek(m: Q.ModeloQD, peek: Estado['peek'], bases: Q.Bases | null, st: EditorState): DecorationSet {
  const c = peek && m.cambios[peek.indice]
  if (!c || !bases) return Decoration.none
  const linea = Math.min(Q.finModificado(c.cambio), st.doc.lines)
  return Decoration.set([Decoration.widget({ widget: new Peek(m, peek!.indice, bases), block: true, side: 1 }).range(st.doc.line(linea).to)])
}

// ───────────────────────────── navegar (QuickDiffEditorController.next / previous) ─────────────────────────────

/** Abre el peek en el cambio siguiente (paso 1) o anterior (-1); con `renglon`, el más cercano a ese renglón. */
function mostrar(view: EditorView, paso: 1 | -1, renglon?: number): boolean {
  const e = view.state.field(campo, false)
  if (!e) return false
  const m = e.modelo
  if (!m.cambios.length) {
    if (e.peek) view.dispatch({ effects: cerrarPeek.of(null) })
    return false
  }
  let i: number
  if (typeof renglon === 'number' || !e.peek) {
    const n = renglon ?? view.state.doc.lineAt(view.state.selection.main.head).number
    i = paso > 0 ? Q.siguienteCercano(m, n, true, e.peek?.fuente) : Q.anteriorCercano(m, n, true, e.peek?.fuente)
  } else {
    const lista = m.porFuente.get(e.peek.fuente) ?? [...m.porFuente.values()][0]!
    i = lista[Q.rot(lista.indexOf(e.peek.indice) + paso, lista.length)]!
  }
  abrirEn(view, i)
  return true
}
function abrirEn(view: EditorView, i: number) {
  const c = view.state.field(campo).modelo.cambios[i]
  if (!c) return
  const doc = view.state.doc
  const l = doc.line(Math.min(Q.finModificado(c.cambio), doc.lines))
  view.dispatch({ effects: abrirPeek.of(i), selection: { anchor: l.from } })
  view.focus()
  // como revealRange del peek: que se vea el cambio y el peek entero, centrando solo si está fuera de la vista
  requestAnimationFrame(() => {
    const alto = view.dom.querySelector<HTMLElement>('.puzel-peek')?.offsetHeight ?? 0
    const b = view.lineBlockAt(l.to)
    const s = view.scrollDOM
    const arriba = b.top - view.defaultLineHeight * Math.max(0, Q.altoDe(c.cambio) - 1)
    const visible = s.scrollTop <= arriba && b.bottom <= s.scrollTop + s.clientHeight
    if (!visible) view.dispatch({ effects: EditorView.scrollIntoView(l.from, { y: 'center' }) })
    else if (b.bottom > s.scrollTop + s.clientHeight - alto) s.scrollTop = Math.min(b.bottom - s.clientHeight + view.defaultLineHeight, arriba)
  })
}
/** «Ir al cambio siguiente / anterior» (Alt+F5): solo mueve el cursor, sin abrir el peek. */
function ir(view: EditorView, paso: 1 | -1): boolean {
  const m = view.state.field(campo, false)?.modelo
  if (!m?.cambios.length) return false
  const n = view.state.doc.lineAt(view.state.selection.main.head).number
  const c = m.cambios[paso > 0 ? Q.siguienteCercano(m, n, false) : Q.anteriorCercano(m, n, false)]!.cambio
  const l = view.state.doc.line(Math.min(Math.max(c.mInicio, 1), view.state.doc.lines))
  view.dispatch({ selection: { anchor: l.from }, effects: EditorView.scrollIntoView(l.from, { y: 'center' }) })
  return true
}
const puedeNavegar = (view: EditorView) => {
  const e = view.state.field(campo, false)
  return !!e && (!e.peek || e.modelo.cambios.length > 1)
}
const cerrar = (view: EditorView) => {
  if (!view.state.field(campo, false)?.peek) return false
  view.dispatch({ effects: cerrarPeek.of(null) })
  view.focus()
  return true
}

// ───────────────────────────── el peek (QuickDiffWidget, PeekViewWidget, ZoneWidget) ─────────────────────────────

class Peek extends WidgetType {
  constructor(readonly modelo: Q.ModeloQD, readonly indice: number, readonly bases: Q.Bases) {
    super()
  }
  eq(o: Peek) {
    return o.modelo === this.modelo && o.indice === this.indice && o.bases === this.bases
  }
  /** La altura como VS Code: el cambio + 2 (flecha, marco, cabecera) + 6 (3 renglones arriba y abajo), sin pasar de 1/3 del editor. */
  medidas(view: EditorView) {
    const lh = view.defaultLineHeight
    const c = this.modelo.cambios[this.indice]!.cambio
    const enRenglones = Math.max(1, Math.floor((view.scrollDOM.clientHeight || 600) / lh))
    const renglones = Math.min(Q.altoDe(c) + 2 + 6, Math.max(12, enRenglones * 0.8), Math.floor(enRenglones / 3))
    const total = Math.round(Math.max(renglones, 5) * lh + 1)
    const flecha = Math.round(lh / 3)
    const marco = 1
    const contenedor = Math.round(total - 2 * flecha - 2 * marco)
    const cabecera = Math.ceil(lh * 1.2)
    return { total, flecha, contenedor, cabecera, cuerpo: Math.max(0, contenedor - cabecera - 1) }
  }
  get estimatedHeight() {
    return -1
  }
  ignoreEvent() {
    return true
  }
  toDOM(view: EditorView) {
    const cfg = view.state.facet(configMargen)
    const col = coloresScm(cfg?.oscuro ?? document.documentElement.classList.contains('dark'))
    const x = this.modelo.cambios[this.indice]!
    const tipo = Q.tipoDe(x.cambio)
    const color = col[tipo === 'agregado' ? 'editorGutter.addedBackground' : tipo === 'modificado' ? 'editorGutter.modifiedBackground' : 'editorGutter.deletedBackground']
    const md = this.medidas(view)
    const gutters = view.dom.querySelector<HTMLElement>('.cm-gutters')?.offsetWidth ?? 0
    const nombre = cfg?.nombre ?? ''

    const raiz = el('div', 'puzel-peek dirty-diff')
    raiz.setAttribute('role', 'region')
    raiz.setAttribute('aria-label', t('pantalla-margen-git.aria.peek', { nombre }))
    Object.assign(raiz.style, { height: `${md.total}px`, marginLeft: `-${gutters}px`, width: `calc(100% + ${gutters}px)` })
    // la flechita que apunta al renglón, en la columna 2 (zoneWidget: «the arrow isn't pretty at column 1»)
    const flecha = el('div', 'puzel-peek-flecha')
    const x0 = gutters + 6 + view.defaultCharacterWidth
    Object.assign(flecha.style, { left: `${x0 - md.flecha}px`, borderWidth: `0 ${md.flecha}px ${md.flecha}px`, borderBottomColor: color })
    const caja = el('div', 'puzel-peek-caja')
    Object.assign(caja.style, { top: `${md.flecha}px`, height: `${md.contenedor}px`, borderColor: color, background: col['editor.background'] })

    // cabecera: [selector] nombre  detalle ........ acciones
    const cabeza = el('div', 'puzel-peek-cabeza')
    Object.assign(cabeza.style, { height: `${md.cabecera}px`, lineHeight: `${md.cabecera}px`, background: col['peekViewTitle.background'] })
    const titulo = el('div', 'puzel-peek-titulo')
    const lista = this.modelo.porFuente.get(x.fuente) ?? []
    const fuentes = Q.fuentesConCambio(this.modelo, this.indice)
    const varias = fuentes.length > 1
    const vars = { fuente: t(`pantalla-margen-git.fuente.${x.fuente}`), i: lista.indexOf(this.indice) + 1, n: lista.length }
    const muchos = this.modelo.cambios.length > 1
    const detalle = t(`pantalla-margen-git.titulo.${varias ? 'multi_' : ''}${muchos ? 'cambios' : 'cambio'}`, vars)
    if (varias) {
      const sel = document.createElement('select')
      sel.className = 'puzel-peek-selector'
      sel.setAttribute('aria-label', t('pantalla-margen-git.selector'))
      sel.title = t('pantalla-margen-git.selector')
      for (const f of fuentes) sel.append(new Option(t(`pantalla-margen-git.fuente.${f}`), f, false, f === x.fuente))
      sel.addEventListener('change', () => abrirEn(view, Q.cambiarFuente(this.modelo, this.indice, sel.value as Q.Fuente)))
      titulo.append(sel)
    }
    const archivo = el('span', 'filename')
    archivo.textContent = nombre
    archivo.title = nombre
    archivo.style.color = col['peekViewTitleLabel.foreground']
    const dir = el('span', 'dirname')
    dir.textContent = detalle
    dir.style.color = col['peekViewTitleDescription.foreground']
    titulo.append(archivo, dir)

    const acciones = el('div', 'puzel-peek-acciones')
    const boton = (icono: string, etiqueta: string, ayuda: string, hacer: () => void, atajo?: string) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = `puzel-peek-accion codicon codicon-${icono}`
      const texto = atajo ? `${etiqueta} (${atajo})` : etiqueta
      b.setAttribute('aria-label', texto)
      b.title = `${texto}\n${ayuda}`
      b.addEventListener('mousedown', (ev) => ev.preventDefault())
      b.addEventListener('click', (ev) => {
        ev.preventDefault()
        hacer()
      })
      acciones.append(b)
      return b
    }
    // el menú scm/change/title de la extensión git: solo para la fuente principal (originalResource con ref "")
    if (x.fuente === 'arbol') {
      if (cfg?.almacenar)
        boton('add', t('pantalla-margen-git.accion.almacenar'), t('pantalla-margen-git.accion.almacenar_ayuda'), () => {
          const n = x.cambio.mInicio
          void cfg.almacenar!(x.mapeo).then(
            () => {
              const l = view.state.doc.line(Math.min(Math.max(n, 1), view.state.doc.lines))
              view.dispatch({ effects: cerrarPeek.of(null), selection: { anchor: l.from } })
              view.focus()
            },
            () => {},
          )
        })
      boton('discard', t('pantalla-margen-git.accion.revertir'), t('pantalla-margen-git.accion.revertir_ayuda'), () => revertir(view, x))
    }
    boton('arrow-down', t('pantalla-margen-git.accion.siguiente'), t('pantalla-margen-git.accion.siguiente_ayuda'), () => mostrar(view, 1), 'Alt+F3')
    boton('arrow-up', t('pantalla-margen-git.accion.anterior'), t('pantalla-margen-git.accion.anterior_ayuda'), () => mostrar(view, -1), 'Shift+Alt+F3')
    boton('close', t('pantalla-margen-git.accion.cerrar'), t('pantalla-margen-git.accion.cerrar_ayuda'), () => cerrar(view), 'Escape')
    cabeza.append(titulo, acciones)

    // cuerpo: el editor de diferencias en línea, con todo el archivo y centrado en el cambio
    const cuerpo = el('div', 'puzel-peek-cuerpo')
    Object.assign(cuerpo.style, { height: `${md.cuerpo}px`, borderTopColor: color })
    caja.append(cabeza, cuerpo)
    raiz.append(flecha, caja)

    const original = Q.renglones(this.bases[x.fuente] ?? '').join('\n')
    const adentro = new EditorView({
      parent: cuerpo,
      state: EditorState.create({
        doc: view.state.doc,
        extensions: [
          ...(cfg?.internas ?? []),
          piezasPeek,
          unifiedMergeView({ original, mergeControls: false, gutter: false, highlightChanges: true, syntaxHighlightDeletions: true }),
          EditorView.editable.of(false),
          EditorState.readOnly.of(true),
          temaAdentro(col),
          keymap.of([
            { key: 'Escape', run: () => cerrar(view) },
            { key: 'Alt-F3', run: () => puedeNavegar(view) && mostrar(view, 1) },
            { key: 'Shift-Alt-F3', run: () => puedeNavegar(view) && mostrar(view, -1) },
          ]),
        ],
      }),
    })
    ;(raiz as HTMLElement & { adentro?: EditorView }).adentro = adentro
    // revealChange: el cambio al medio
    const c = x.cambio
    const [desde, hasta] = c.mFin === 0 ? [c.mInicio, c.mInicio + 1] : c.oFin > 0 ? [c.mInicio - 1, c.mFin + 1] : [c.mInicio, c.mFin]
    requestAnimationFrame(() => {
      const d = adentro.state.doc
      const medio = Math.min(Math.max(Math.round((desde + hasta) / 2), 1), d.lines)
      adentro.dispatch({ effects: EditorView.scrollIntoView(d.line(medio).from, { y: 'center' }), selection: { anchor: d.line(Math.min(Math.max(c.mInicio, 1), d.lines)).from } })
    })
    return raiz
  }
  destroy(dom: HTMLElement) {
    ;(dom as HTMLElement & { adentro?: EditorView }).adentro?.destroy()
  }
}
const el = (tag: string, clase: string) => {
  const e = document.createElement(tag)
  e.className = clase
  return e
}

/** «Revertir el cambio» (git.revertChange): esos renglones vuelven a como están en el índice, y se guarda. */
function revertir(view: EditorView, x: Q.CambioQD) {
  const e = view.state.field(campo)
  if (e.bases?.arbol == null) return
  const ed = Q.edicionParaRevertir(view.state.doc.toString(), e.bases.arbol, x.mapeo)
  view.dispatch({ changes: { from: ed.desde, to: ed.hasta, insert: ed.texto }, effects: cerrarPeek.of(null), userEvent: 'input.revert' })
  const d = view.state.doc
  const l = d.line(Math.min(Math.max(x.cambio.mInicio, 1), d.lines))
  view.dispatch({ selection: { anchor: l.from } })
  view.focus()
  view.state.facet(configMargen)?.guardar?.()
}

function temaAdentro(c: ColoresScm) {
  return EditorView.theme({
    '&': { height: '100%', backgroundColor: c['editor.background'] },
    '.cm-scroller': { overflow: 'auto' },
    '.cm-gutters': { backgroundColor: c['editor.background'] },
    '.cm-changedLine': { backgroundColor: `${c['diffEditor.insertedLineBackground']} !important` },
    '.cm-changedText': { background: `${c['diffEditor.insertedTextBackground']} !important` },
    '.cm-deletedChunk': { backgroundColor: 'transparent !important', paddingLeft: '0' },
    '.cm-deletedChunk .cm-deletedLine': { backgroundColor: c['diffEditor.removedLineBackground'], padding: '0 2px 0 6px' },
    '.cm-deletedChunk .cm-deletedText, .cm-deletedText': { background: `${c['diffEditor.removedTextBackground']} !important` },
    // renglones enteros (diffWholeLineAdd/DeleteDecoration): el tono fuerte va de punta a punta
    '.vs-entera': { backgroundImage: `linear-gradient(${c['diffEditor.insertedTextBackground']}, ${c['diffEditor.insertedTextBackground']})` },
    '.cm-deletedChunk .cm-deletedLine.vs-entera': { backgroundImage: `linear-gradient(${c['diffEditor.removedTextBackground']}, ${c['diffEditor.removedTextBackground']})` },
    '.vs-entera .cm-changedText, .cm-deletedChunk .vs-entera .cm-deletedText': { background: 'none !important' },
    // las dos columnas de números, con el margen pintado en lo cambiado
    '.cm-gutterElement.vs-g-sale': { backgroundColor: c['diffEditor.removedLineBackground'] },
    '.cm-gutterElement.vs-g-entra': { backgroundColor: c['diffEditor.insertedLineBackground'] },
    '.vs-numeros .cm-gutterElement': { padding: '0 6px 0 8px', minWidth: '28px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' },
    '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' },
  })
}

// ───────────────────────────── el margen y el clic (QuickDiffEditorController.onEditorMouseDown/Up) ─────────────────────────────

const margen = gutter({
  class: 'puzel-qd-margen',
  markers: (v) => v.state.field(campo).margen,
  domEventHandlers: {
    mousedown(view, linea, ev) {
      const e = ev as MouseEvent
      if (e.button !== 0 || !(e.target as HTMLElement).closest?.('.dirty-diff-glyph')) return false
      const n = view.state.doc.lineAt(linea.from).number
      const st = view.state.field(campo)
      const i = st.modelo.cambios.findIndex((c) => Q.tocaRenglon(n, c.cambio))
      if (i < 0) return false
      e.preventDefault()
      if (st.peek?.indice === i) cerrar(view)
      else mostrar(view, 1, n)
      return true
    },
  },
})

/** Recalcula 200 ms después de escribir (ThrottledDelayer(200) de QuickDiffModel). */
const recalculo = ViewPlugin.fromClass(
  class {
    reloj: ReturnType<typeof setTimeout> | undefined
    constructor(readonly view: EditorView) {}
    update(u: ViewUpdate) {
      if (!u.docChanged || !u.state.field(campo).bases) return
      clearTimeout(this.reloj)
      this.reloj = setTimeout(() => {
        const e = this.view.state.field(campo, false)
        if (e?.bases) this.view.dispatch({ effects: ponerModelo.of(Q.armarModelo(this.view.state.doc.toString(), e.bases)) })
      }, 200)
    }
    destroy() {
      clearTimeout(this.reloj)
    }
  },
)

// ───────────────────────────── la regla de la barra de desplazamiento (DecorationsOverviewRuler) ─────────────────────────────

const ANCHO_REGLA = 14 // verticalScrollbarSize
interface Medida { alto: number; total: number; marcas: { m: Q.Marca; y1: number; y2: number }[]; cursor: number; col: ColoresScm; foco: boolean }
const regla = ViewPlugin.fromClass(
  class {
    lienzo = document.createElement('canvas')
    constructor(readonly view: EditorView) {
      this.lienzo.className = 'puzel-regla'
      this.lienzo.setAttribute('aria-hidden', 'true')
      view.dom.appendChild(this.lienzo)
      this.pedir()
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.geometryChanged || u.viewportChanged || u.selectionSet || u.startState.field(campo) !== u.state.field(campo)) this.pedir()
    }
    pedir() {
      this.view.requestMeasure({ key: this, read: (v) => this.leer(v), write: (m) => this.dibujar(m) })
    }
    leer(v: EditorView): Medida {
      const s = v.scrollDOM
      const e = v.state.field(campo)
      const doc = v.state.doc
      const arriba = v.documentPadding.top
      const lh = v.defaultLineHeight
      const y = (n: number) => v.lineBlockAt(doc.line(Math.min(Math.max(n, 1), doc.lines)).from)
      const marcas = e.marcas.map((m) => ({ m, y1: arriba + y(m.desde).top, y2: arriba + y(m.hasta).top + lh }))
      const cursor = arriba + y(doc.lineAt(v.state.selection.main.head).number).top
      const cfg = v.state.facet(configMargen)
      return { alto: s.clientHeight, total: Math.max(s.scrollHeight, 1), marcas, cursor, col: coloresScm(cfg?.oscuro ?? document.documentElement.classList.contains('dark')), foco: v.hasFocus }
    }
    dibujar(x: Medida) {
      const pr = window.devicePixelRatio || 1
      const c = this.lienzo
      c.style.height = `${x.alto}px`
      const W = (ANCHO_REGLA * pr) | 0
      const H = (x.alto * pr) | 0
      if (c.width !== W) c.width = W
      if (c.height !== H) c.height = H
      const g = c.getContext('2d')
      if (!g) return
      g.clearRect(0, 0, W, H)
      const razon = H / x.total
      const min = (6 * pr) | 0
      const medio = (min / 2) | 0
      // tres carriles; git va en el izquierdo (OverviewRulerLane.Left)
      const resto = W - 1
      const izq = Math.floor(resto / 3)
      const grupos: [string, typeof x.marcas][] = (['agregado', 'modificado', 'borrado'] as const).map((tipo) => [
        x.col[tipo === 'agregado' ? 'editorOverviewRuler.addedForeground' : tipo === 'modificado' ? 'editorOverviewRuler.modifiedForeground' : 'editorOverviewRuler.deletedForeground'],
        x.marcas.filter((m) => m.m.tipo === tipo).sort((a, b) => a.y1 - b.y1),
      ])
      for (const [color, ms] of grupos) {
        if (!ms.length) continue
        g.fillStyle = color
        let py1 = 0
        let py2 = 0
        ms.forEach((m, i) => {
          let y1 = (m.y1 * razon) | 0
          let y2 = (m.y2 * razon) | 0
          if (y2 - y1 < min) {
            let yc = ((y1 + y2) / 2) | 0
            if (yc < medio) yc = medio
            else if (yc + medio > H) yc = H - medio
            y1 = yc - medio
            y2 = yc + medio
          }
          if (i === 0 || y1 > py2 + 1) {
            if (i !== 0) g.fillRect(1, py1, izq, py2 - py1)
            py1 = y1
            py2 = y2
          } else if (y2 > py2) py2 = y2
        })
        g.fillRect(1, py1, izq, py2 - py1)
      }
      // el cursor (2 px, todo el ancho)
      const ch = (2 * pr) | 0
      let yc = (x.cursor * razon) | 0
      if (yc < ch / 2) yc = (ch / 2) | 0
      else if (yc + ch / 2 > H) yc = H - ((ch / 2) | 0)
      g.fillStyle = x.col['editorCursor.foreground']
      g.fillRect(1, yc - ((ch / 2) | 0), W - 1, ch)
      // el borde (editorOverviewRuler.border)
      g.beginPath()
      g.lineWidth = 1
      g.strokeStyle = x.col['editorOverviewRuler.border']
      g.moveTo(0, 0)
      g.lineTo(0, H)
      g.moveTo(1, 0)
      g.lineTo(W, 0)
      g.stroke()
    }
    destroy() {
      this.lienzo.remove()
    }
  },
)

// ───────────────────────────── estilos (dirtydiffDecorator.css + el ancho de 3 px de QuickDiffWorkbenchController) ─────────────────────────────

const estilos = EditorView.baseTheme({
  '&.puzel-con-margen': { isolation: 'isolate' },
  '.puzel-qd-margen': { width: '10px' },
  '.puzel-qd-margen .cm-gutterElement': { position: 'relative', overflow: 'visible' },
  '.dirty-diff-glyph': { position: 'relative', boxSizing: 'border-box', width: '3px', height: '100%', marginLeft: '5px', zIndex: '5', cursor: 'pointer' },
  '.dirty-diff-glyph::before': { position: 'absolute', content: '""', height: '100%', width: '0', left: '-2px', transition: 'width 80ms linear, left 80ms linear' },
  '.dirty-diff-added, .dirty-diff-modified': { borderLeft: '3px solid' },
  '.dirty-diff-added.primary': { borderLeftColor: 'var(--vscode-editorGutter-addedBackground)' },
  '.dirty-diff-added.primary::before': { background: 'var(--vscode-editorGutter-addedBackground)' },
  '.dirty-diff-added.secondary': { borderLeftColor: 'var(--vscode-editorGutter-addedSecondaryBackground)' },
  '.dirty-diff-added.secondary::before': { background: 'var(--vscode-editorGutter-addedSecondaryBackground)' },
  '.dirty-diff-modified.primary': { borderLeftColor: 'var(--vscode-editorGutter-modifiedBackground)' },
  '.dirty-diff-modified.primary::before': { background: 'var(--vscode-editorGutter-modifiedBackground)' },
  '.dirty-diff-modified.secondary': { borderLeftColor: 'var(--vscode-editorGutter-modifiedSecondaryBackground)' },
  '.dirty-diff-modified.secondary::before': { background: 'var(--vscode-editorGutter-modifiedSecondaryBackground)' },
  '.dirty-diff-deleted::after': {
    content: '""',
    position: 'absolute',
    bottom: '-4px',
    boxSizing: 'border-box',
    width: '4px',
    height: '0',
    zIndex: '9',
    borderTop: '4px solid transparent',
    borderBottom: '4px solid transparent',
    pointerEvents: 'none',
    transition: 'border-top-width 80ms linear, border-bottom-width 80ms linear, bottom 80ms linear, top 80ms linear',
  },
  '.dirty-diff-deleted.top::after': { bottom: 'auto', top: '-4px' },
  '.dirty-diff-deleted.primary::after': { borderLeft: '4px solid var(--vscode-editorGutter-deletedBackground)' },
  '.dirty-diff-deleted.secondary::after': { borderLeft: '4px solid var(--vscode-editorGutter-deletedSecondaryBackground)' },
  '.dirty-diff-deleted::before': { marginLeft: '3px', height: '0', bottom: '0', transition: 'height 80ms linear' },
  '.dirty-diff-deleted.top::before': { bottom: 'auto', top: '0' },
  '.dirty-diff-deleted.primary::before': { background: 'var(--vscode-editorGutter-deletedBackground)' },
  '.dirty-diff-deleted.secondary::before': { background: 'var(--vscode-editorGutter-deletedSecondaryBackground)' },
  // scm.diffDecorationsGutterAction = "diff": al pasar, la marca se ensancha a 6 px
  '.dirty-diff-glyph:hover::before': { height: '100%', width: '6px', left: '-6px' },
  '.dirty-diff-deleted:hover::after': { bottom: '0', borderTopWidth: '0', borderBottomWidth: '0' },
  '.dirty-diff-deleted.top:hover::after': { top: '0', bottom: 'auto' },

  // la barra de desplazamiento como la de VS Code (14 px, deslizador cuadrado), con la regla detrás
  // (solo en el editor con margen y en el de adentro del peek; los demás editores de Puzel quedan como están)
  '&.puzel-con-margen > .cm-scroller, .puzel-peek .cm-scroller': { overflowY: 'scroll', scrollbarWidth: 'auto', scrollbarColor: 'auto' },
  '&.puzel-con-margen > .cm-scroller::-webkit-scrollbar, .puzel-peek .cm-scroller::-webkit-scrollbar': { width: `${ANCHO_REGLA}px`, height: '10px' },
  '&.puzel-con-margen > .cm-scroller::-webkit-scrollbar-track, &.puzel-con-margen > .cm-scroller::-webkit-scrollbar-corner, .puzel-peek .cm-scroller::-webkit-scrollbar-track, .puzel-peek .cm-scroller::-webkit-scrollbar-corner': { background: 'transparent' },
  '&.puzel-con-margen > .cm-scroller::-webkit-scrollbar-thumb, .puzel-peek .cm-scroller::-webkit-scrollbar-thumb': { background: 'var(--vscode-scrollbarSlider-background)', borderRadius: '0' },
  '&.puzel-con-margen > .cm-scroller::-webkit-scrollbar-thumb:hover, .puzel-peek .cm-scroller::-webkit-scrollbar-thumb:hover': { background: 'var(--vscode-scrollbarSlider-hoverBackground)' },
  '&.puzel-con-margen > .cm-scroller::-webkit-scrollbar-thumb:active, .puzel-peek .cm-scroller::-webkit-scrollbar-thumb:active': { background: 'var(--vscode-scrollbarSlider-activeBackground)' },
  '.puzel-regla': { position: 'absolute', top: '0', right: '0', width: `${ANCHO_REGLA}px`, zIndex: '-1', pointerEvents: 'none' },

  // el peek (peekViewWidget.css, zoneWidget.css; acciones de actionbar.css)
  '.puzel-peek': { position: 'relative', zIndex: '201', boxSizing: 'border-box', cursor: 'default', whiteSpace: 'normal' },
  '.puzel-peek-flecha': { position: 'absolute', top: '0', width: '0', height: '0', borderStyle: 'solid', borderColor: 'transparent' },
  '.puzel-peek-caja': { position: 'absolute', left: '0', right: '0', borderTop: '1px solid', borderBottom: '1px solid', overflow: 'hidden', boxShadow: '0 0 12px rgba(0, 0, 0, 0.14)' },
  '.puzel-peek-cabeza': { boxSizing: 'border-box', display: 'flex', justifyContent: 'space-between', flexWrap: 'nowrap', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe WPC", "Segoe UI", system-ui, Ubuntu, "Droid Sans", sans-serif' },
  '.puzel-peek-titulo': { display: 'flex', alignItems: 'baseline', fontSize: '13px', marginLeft: '20px', minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  '.puzel-peek-titulo .filename': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  '.puzel-peek-titulo .dirname': { fontSize: '0.9em', marginLeft: '0.5em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  '.puzel-peek-selector': {
    marginRight: '10px',
    alignSelf: 'center',
    minWidth: '100px',
    minHeight: '18px',
    padding: '0 23px 0 8px',
    fontSize: '13px',
    borderRadius: '2px',
    border: '1px solid var(--vscode-dropdown-border)',
    background: 'var(--vscode-dropdown-background)',
    color: 'var(--vscode-dropdown-foreground)',
    cursor: 'pointer',
  },
  '.puzel-peek-acciones': { flex: '1', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', paddingRight: '2px' },
  '.puzel-peek-accion': {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'content-box',
    width: '16px',
    height: '16px',
    padding: '3px',
    border: 'none',
    borderRadius: '5px',
    background: 'transparent',
    color: 'var(--vscode-icon-foreground)',
    cursor: 'pointer',
  },
  '.puzel-peek-accion:hover': { background: 'var(--vscode-toolbar-hoverBackground)' },
  '.puzel-peek-accion:focus-visible': { outline: '1px solid var(--vscode-focusBorder)', outlineOffset: '-1px' },
  '.puzel-peek-cuerpo': { position: 'relative', borderTop: '1px solid' },
})

/** Pone los colores del tema (Dark Modern / Light Modern) como variables --vscode-* en el editor. */
const variables = EditorView.editorAttributes.compute([configMargen], (st) => {
  const cfg = st.facet(configMargen)
  return { class: 'puzel-con-margen', style: variablesCss(coloresScm(cfg?.oscuro ?? true)) }
})

export const margenGit: Extension = [
  campo,
  margen,
  recalculo,
  regla,
  estilos,
  variables,
  keymap.of([
    { key: 'Alt-F3', run: (v) => puedeNavegar(v) && mostrar(v, 1) },
    { key: 'Shift-Alt-F3', run: (v) => puedeNavegar(v) && mostrar(v, -1) },
    { key: 'Alt-F5', run: (v) => ir(v, 1) },
    { key: 'Shift-Alt-F5', run: (v) => ir(v, -1) },
    { key: 'Escape', run: cerrar },
  ]),
]

/** Para las pruebas y la consola: el modelo y las marcas de un editor. */
export const estadoMargen = (st: EditorState) => st.field(campo, false) ?? null
