/**
 * El editor de diferencias, igual al de VS Code (src/vs/editor/browser/widget/diffEditor): lado a lado (y en línea solo
 * cuando no hay espacio, o si se elige), colores de diffEditor de Dark/Light Modern, relleno diagonal en los huecos,
 * regiones sin cambios plegables («N líneas ocultas»; de fábrica apagado, como VS Code), números de los dos lados, el canal con «Revertir bloque» y
 * «Almacenar bloque provisionalmente», Alt+F5 / Mayús+Alt+F5 para ir de cambio en cambio, y la derecha editable cuando
 * es el árbol de trabajo (se guarda con Ctrl+S, igual que el editor).
 *
 *   <EditorDiferencias app={id} clave={pestana} ... />   la pestaña (Archivos.tsx)
 *   <VisorDiferencias original modificado ruta ... />    solo el visor (p. ej. «cambió desde afuera» en Codigo.tsx)
 *   abrirDiferencias({ app, ruta, lado: 'arbol' })        abre la pestaña desde cualquier parte (./diferencias.ts)
 */
import '@vscode/codicons/dist/codicon.css'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as EventoMouse, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChangeSet, EditorState, EditorView, Transaction, basicSetup, type Extension } from '@uiw/react-codemirror'
import { MergeView, getChunks, getOriginalDoc, originalDocChangeEffect, unifiedMergeView, type Chunk } from '@codemirror/merge'
import { Espera } from '@/components/piezas-ui'
import { toast } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { useTheme } from '@/lib/theme'
import { pedir, textoDe } from '@/lib/taller'
import { colores, lenguaje, tema } from '../Codigo'
import {
  aTramo, cambioVecino, conservarRegiones, deDiferencias, marcarPalabras, mostrarMasAbajo, mostrarMasArriba, mostrarTodo, plegarTodo, regionesSinCambios,
  tituloDiferencias, useDiferencias, vistaDiferencias, type QueDif, type Region, type Tramo,
} from './diferencias'
import { alCambiarScm, avisarScm } from './evento'
import type { Diferencia } from './tipos'
import { control, conPalabras, piezasVisor, ponerRegiones, temaVisor, type AccionBloque, type LadoVisor } from './visor-cm'

// ── Colores exactos de VS Code (editorColors.ts + dark_modern.json / light_modern.json) ───────────────────────────────
const colorVs = (oscuro: boolean): CSSProperties =>
  ({
    '--vs-ins-linea': 'rgba(155, 185, 85, 0.2)', // diffEditor.insertedLineBackground
    '--vs-del-linea': 'rgba(255, 0, 0, 0.2)', // diffEditor.removedLineBackground
    '--vs-ins-texto': oscuro ? '#9ccc2c33' : '#9ccc2c40', // diffEditor.insertedTextBackground
    '--vs-del-texto': '#ff000033', // diffEditor.removedTextBackground
    '--vs-diagonal': oscuro ? '#cccccc33' : '#22222233', // diffEditor.diagonalFill
    '--vs-oculto-fondo': oscuro ? '#181818' : '#f8f8f8', // diffEditor.unchangedRegionBackground (= sideBar.background)
    '--vs-oculto-texto': oscuro ? '#cccccc' : '#3b3b3b', // diffEditor.unchangedRegionForeground (= foreground)
    '--vs-oculto-sombra': oscuro ? '#000000' : '#737373bf', // diffEditor.unchangedRegionShadow
    '--vs-sincambio': oscuro ? '#74747429' : '#b8b8b829', // diffEditor.unchangedCodeBackground
    '--vs-num': '#6e7681', // editorLineNumber.foreground
    '--vs-num-activo': oscuro ? '#cccccc' : '#171184', // editorLineNumber.activeForeground
    '--vs-foco': oscuro ? '#0078d4' : '#005fb8', // focusBorder
    '--vs-sombra': oscuro ? '#000000' : '#dddddd', // scrollbar.shadow
    '--vs-item-fondo': oscuro ? '#37373d' : '#d5d8e9', // editorGutter.itemBackground
    '--vs-item-glifo': oscuro ? '#cccccc' : '#3b3b3b', // editorGutter.itemGlyphForeground (= editor.foreground)
    '--vs-separador': oscuro ? '#454545' : '#3b3b3b33', // menu.separatorBackground
    '--vs-toolbar-hover': oscuro ? '#5a5d5e50' : '#b8b8b850', // toolbar.hoverBackground
    '--vs-texto': oscuro ? '#cccccc' : '#3b3b3b',
    '--vs-enlace': oscuro ? '#4e94ce' : '#0000ff', // editorLink.activeForeground
    '--vs-fondo': 'var(--background)',
    '--vs-resumen-sale': '#ff000066', // diffEditorOverview.removedForeground (= removedTextBackground × 2)
    '--vs-resumen-entra': oscuro ? '#9ccc2c66' : '#9ccc2c80', // diffEditorOverview.insertedForeground
    '--vs-resumen-fondo': oscuro ? 'rgba(255, 255, 255, 0.01)' : 'rgba(0, 0, 0, 0.03)', // .diffOverview
    '--vs-slider': oscuro ? 'rgba(121, 121, 121, 0.4)' : 'rgba(100, 100, 100, 0.4)', // scrollbarSlider.background
    '--vs-slider-hover': oscuro ? 'rgba(100, 100, 100, 0.7)' : 'rgba(100, 100, 100, 0.7)', // scrollbarSlider.hoverBackground
    '--vs-slider-activo': oscuro ? 'rgba(191, 191, 191, 0.4)' : 'rgba(0, 0, 0, 0.6)', // scrollbarSlider.activeBackground
    '--vs-fuente-ui': 'var(--font-sans)',
  }) as CSSProperties
/** Lo que va fuera de CodeMirror: la sombra entre los dos lados (side-by-side .editor.original/.modified) y la altura. */
const CSS = `
.vs-dif .cm-mergeView { height: 100%; }
.vs-dif .cm-mergeViewEditor:first-child { box-shadow: 6px 0 5px -5px var(--vs-sombra); position: relative; z-index: 1; }
.vs-dif .cm-mergeViewEditor + .cm-mergeViewEditor { box-shadow: -6px 0 5px -5px var(--vs-sombra); }
.vs-dif .cm-mergeViewEditors { min-height: 100%; }
.vs-dif > .cm-editor { height: 100%; }
.vs-dif .cm-mergeView .cm-scroller { scrollbar-width: none; }
.vs-barra-h { position: absolute; bottom: 0; height: 12px; overflow-x: scroll; overflow-y: hidden; z-index: 4; opacity: 0; transition: opacity 0.8s; scrollbar-width: auto; scrollbar-color: auto; }
.vs-dif:hover > .vs-barra-h { opacity: 1; transition: opacity 0.1s; }
.vs-barra-h > div { height: 1px; }
.vs-barra-h::-webkit-scrollbar { height: 12px; background: transparent; }
.vs-barra-h::-webkit-scrollbar-button { display: none; }
.vs-barra-h::-webkit-scrollbar-thumb { background: var(--vs-slider); }
.vs-barra-h::-webkit-scrollbar-thumb:hover { background: var(--vs-slider-hover); }
.vs-barra-h::-webkit-scrollbar-thumb:active { background: var(--vs-slider-activo); }
.vs-dif .cm-editor { background: var(--vs-fondo); }
.vs-resumen { background: var(--vs-resumen-fondo); }
.vs-resumen-vista { background: var(--vs-slider); }
.vs-resumen-vista:hover { background: var(--vs-slider-hover); }
.vs-resumen-vista:active { background: var(--vs-slider-activo); }
.vs-dif .cm-mergeView, .vs-dif > .cm-editor > .cm-scroller { scrollbar-width: none; }
.vs-dif .cm-mergeView::-webkit-scrollbar, .vs-dif > .cm-editor > .cm-scroller::-webkit-scrollbar { width: 0; }
`

/**
 * Lado a lado, como VS Code: los dos lados se corren juntos hacia el costado, y cada uno lleva su barra al pie del visor
 * (la del propio CodeMirror quedaría al final del archivo, fuera de la vista).
 */
function barrasAbajo(el: HTMLElement, a: EditorView, b: EditorView): () => void {
  const lados = [a, b].map((v) => {
    const barra = document.createElement('div')
    barra.className = 'vs-barra-h'
    barra.setAttribute('aria-hidden', 'true')
    const largo = barra.appendChild(document.createElement('div'))
    el.appendChild(barra)
    return { s: v.scrollDOM, barra, largo }
  })
  const todos = lados.flatMap((l) => [l.s, l.barra])
  const correr = (e: Event) => {
    const x = (e.currentTarget as HTMLElement).scrollLeft
    // el lado más corto llega hasta donde puede y no devuelve al otro
    for (const o of todos) if (o !== e.currentTarget && Math.abs(o.scrollLeft - Math.min(x, o.scrollWidth - o.clientWidth)) > 1) o.scrollLeft = x
  }
  const ultimo = new Map<HTMLElement, number>()
  const alCorrer = (e: Event) => {
    const o = e.currentTarget as HTMLElement
    if (ultimo.get(o) === o.scrollLeft) return
    ultimo.set(o, o.scrollLeft)
    correr(e)
    for (const t of todos) ultimo.set(t, t.scrollLeft)
  }
  const medir = () => {
    const caja = el.getBoundingClientRect()
    for (const l of lados) {
      const r = l.s.getBoundingClientRect()
      l.barra.style.left = `${r.left - caja.left}px`
      l.barra.style.width = `${r.width}px`
      l.barra.style.display = l.s.scrollWidth > l.s.clientWidth + 1 ? '' : 'none'
      l.largo.style.width = `${l.s.scrollWidth}px`
    }
  }
  for (const o of todos) o.addEventListener('scroll', alCorrer, { passive: true })
  const ro = new ResizeObserver(medir)
  for (const v of [a, b]) (ro.observe(v.scrollDOM), ro.observe(v.contentDOM))
  medir()
  return () => {
    ro.disconnect()
    for (const o of todos) o.removeEventListener('scroll', alCorrer)
    for (const l of lados) l.barra.remove()
  }
}

// ── El visor ────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface ApiVisor {
  /** al cambio siguiente (1) o anterior (-1) */
  ir: (paso: 1 | -1) => void
  texto: () => string
  /** pone textos nuevos sin rearmar (si el de la derecha es igual, no lo toca) */
  ponerTextos: (original: string, modificado: string) => void
  enfocar: () => void
}
export interface PropsVisor {
  original: string
  modificado: string
  /** para elegir el lenguaje (colores de código iguales al editor de Puzel) */
  ruta: string
  tituloOriginal?: string
  tituloModificado?: string
  editable?: boolean
  /** 'auto': lado a lado si hay espacio (con las preferencias de la pestaña de diferencias) */
  vista: 'lado' | 'linea' | 'auto'
  plegar?: boolean
  /** los botones del canal de cada bloque (vacío: no hay canal) */
  acciones?: AccionBloque[]
  /** se apretó un botón de un bloque; `revertirAca` revierte ese bloque solo en lo que se ve (queda sin guardar) */
  alBloque?: (accion: string, tramo: Tramo, revertirAca: () => void) => void
  onCambio?: (texto: string) => void
  className?: string
}
type Docs = { a: EditorView | null; b: EditorView; mv: MergeView | null }

export const VisorDiferencias = forwardRef<ApiVisor, PropsVisor>(function VisorDiferencias(p, ref) {
  const tr = useT()
  const oscuro = useTheme((s) => s.theme === 'dark')
  const caja = useRef<HTMLDivElement>(null)
  const afuera = useRef<HTMLDivElement>(null)
  const [ancho, setAncho] = useState(0)
  useLayoutEffect(() => {
    if (p.vista !== 'auto' || !afuera.current) return
    const ro = new ResizeObserver(([e]) => e && setAncho(Math.round(e.contentRect.width)))
    ro.observe(afuera.current)
    return () => ro.disconnect()
  }, [p.vista])
  const vista = p.vista === 'auto' ? vistaDiferencias({ ladoALado: leer('puzel-diff-lado', true), autoEnLinea: leer('puzel-diff-auto', true), ancho }) : p.vista
  const vistas = useRef<Docs | null>(null)
  const [scroller, setScroller] = useState<HTMLElement | null>(null)
  const regiones = useRef<Region[]>([])
  const ult = useRef(p)
  ult.current = p
  const plegar = p.plegar ?? false
  const plegarRef = useRef(plegar)
  plegarRef.current = plegar
  const palabras = marcarPalabras(p.original.split('\n').length, p.modificado.split('\n').length)
  const claveAcciones = (p.acciones ?? []).map((a) => `${a.id}:${a.icono}:${a.titulo}`).join('|')

  const aplicarRegiones = useCallback((rs: Region[]) => {
    regiones.current = rs
    const v = vistas.current
    if (!v) return
    for (const x of [v.a, v.b]) x?.dispatch({ effects: ponerRegiones.of(rs) })
  }, [])
  const docA = () => {
    const v = vistas.current!
    return v.a ? v.a.state.doc : getOriginalDoc(v.b.state)
  }
  const recalcular = useCallback(() => {
    const v = vistas.current
    if (!v) return
    const A = v.a ? v.a.state.doc : getOriginalDoc(v.b.state)
    const B = v.b.state.doc
    const ts = (getChunks(v.b.state)?.chunks ?? []).map((c) => aTramo(c, A, B))
    aplicarRegiones(plegarRef.current ? conservarRegiones(regiones.current, regionesSinCambios(ts, A.lines, B.lines)) : [])
  }, [aplicarRegiones])
  useEffect(() => void (vistas.current && recalcular()), [plegar, recalcular])

  // se arma de nuevo al cambiar de vista, de tema, de archivo o de botones; los textos nuevos se ponen sin rearmar
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    const x = ult.current
    const enLinea = vista === 'linea'
    const ctrl = (lado: LadoVisor) =>
      control.of({
        lado,
        texto: tr,
        acciones: lado === 'a' ? [] : (ult.current.acciones ?? []),
        region: (i, que, n) => {
          const r = regiones.current[i]
          if (!r) return
          const nueva = que === 'arriba' ? mostrarMasArriba(r, n) : que === 'abajo' ? mostrarMasAbajo(r, n) : que === 'todo' ? mostrarTodo(r) : plegarTodo(r)
          aplicarRegiones(regiones.current.map((y, j) => (j === i ? nueva : y)))
        },
        alBloque: (accion, c: Chunk, view) => {
          const A = docA()
          const B = view.state.doc
          const revertirAca = () => {
            let insert = A.sliceString(c.fromA, Math.max(c.fromA, c.toA - 1))
            if (c.fromA !== c.toA && c.toB <= B.length) insert += view.state.lineBreak
            view.dispatch({ changes: { from: c.fromB, to: Math.min(B.length, c.toB), insert }, userEvent: 'revert' })
          }
          ult.current.alBloque?.(accion, aTramo(c, A, B), revertirAca)
        },
      })
    const comunes = (lado: LadoVisor, editable: boolean, titulo: string): Extension[] => [
      basicSetup({ lineNumbers: false, foldGutter: false, highlightActiveLineGutter: false, autocompletion: false, closeBrackets: editable, highlightSelectionMatches: false, crosshairCursor: false }),
      ...lenguaje(x.ruta),
      tema,
      colores(oscuro),
      temaVisor,
      ctrl(lado),
      conPalabras.of(palabras),
      piezasVisor({ lado, canal: lado !== 'a' && (x.acciones?.length ?? 0) > 0 }),
      editable ? [] : EditorState.readOnly.of(true),
      EditorView.contentAttributes.of({ 'aria-label': titulo }),
    ]
    const escuchar = EditorView.updateListener.of((u) => {
      if (u.docChanged) ult.current.onCambio?.(u.state.doc.toString())
      if (getChunks(u.state)?.chunks !== getChunks(u.startState)?.chunks) queueMicrotask(recalcular)
    })
    const titA = tr('pantalla-diferencias.editor.original', { titulo: x.tituloOriginal ?? x.ruta })
    const titB = tr('pantalla-diferencias.editor.modificado', { titulo: x.tituloModificado ?? x.ruta })
    const textoB = vistas.current?.b.state.doc.toString() ?? x.modificado
    const textoA = vistas.current ? docA().toString() : x.original
    const diffConfig = { scanLimit: palabras ? 500 : 50, timeout: 5000 }
    let docs: Docs
    if (enLinea) {
      const b = new EditorView({
        parent: el,
        state: EditorState.create({
          doc: textoB,
          extensions: [
            comunes('unico', !!x.editable, titB),
            unifiedMergeView({ original: textoA, highlightChanges: palabras, gutter: false, mergeControls: false, syntaxHighlightDeletions: true, diffConfig }),
            escuchar,
          ],
        }),
      })
      docs = { a: null, b, mv: null }
    } else {
      const mv = new MergeView({
        parent: el,
        a: { doc: textoA, extensions: comunes('a', false, titA) },
        b: { doc: textoB, extensions: [comunes('b', !!x.editable, titB), escuchar] },
        highlightChanges: palabras,
        gutter: false,
        diffConfig,
      })
      docs = { a: mv.a, b: mv.b, mv }
    }
    const sinBarras = docs.a ? barrasAbajo(el, docs.a, docs.b) : null
    const primera = !vistas.current
    vistas.current = docs
    setScroller(docs.mv ? docs.mv.dom : docs.b.scrollDOM)
    recalcular()
    // VS Code: al abrir, se va al primer cambio
    if (primera) requestAnimationFrame(() => {
      const c = getChunks(docs.b.state)?.chunks[0]
      if (c) docs.b.dispatch({ effects: EditorView.scrollIntoView(Math.min(c.fromB, docs.b.state.doc.length), { y: 'center' }) })
    })
    return () => {
      sinBarras?.()
      if (docs.mv) docs.mv.destroy()
      else docs.b.destroy()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista, oscuro, p.ruta, p.editable, palabras, claveAcciones, tr])
  useEffect(() => () => void (vistas.current = null), [])

  const api = useRef<ApiVisor | null>(null)
  api.current = {
    ir: (paso) => {
      const v = vistas.current
      if (!v) return
      const st = v.b.state
      const d = st.doc
      const inicios = (getChunks(st)?.chunks ?? []).map((c) => d.lineAt(Math.min(c.fromB, d.length)).number)
      const n = cambioVecino(inicios, d.lineAt(st.selection.main.head).number, paso)
      if (n === null) return
      const pos = d.line(n).from
      v.b.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) })
      v.b.focus()
    },
    texto: () => vistas.current?.b.state.doc.toString() ?? ult.current.modificado,
    enfocar: () => vistas.current?.b.focus(),
    ponerTextos: (o, m) => {
      const v = vistas.current
      if (!v) return
      if (docA().toString() !== o) {
        if (v.a) v.a.dispatch({ changes: cambioMinimo(v.a.state.doc.toString(), o), annotations: Transaction.addToHistory.of(false) })
        else {
          const viejo = getOriginalDoc(v.b.state)
          v.b.dispatch({ effects: originalDocChangeEffect(v.b.state, ChangeSet.of([cambioMinimo(viejo.toString(), o)], viejo.length)) })
        }
      }
      const b = v.b.state.doc.toString()
      if (b !== m) v.b.dispatch({ changes: cambioMinimo(b, m), annotations: Transaction.addToHistory.of(false) })
    },
  }
  useImperativeHandle(ref, () => api.current!)
  // los textos nuevos se ponen sin rearmar (si la derecha ya es igual, porque se está escribiendo en ella, no se toca)
  useEffect(() => api.current?.ponerTextos(p.original, p.modificado), [p.original, p.modificado])

  return (
    <div ref={afuera} className={cn('vs-dif relative min-h-0 flex-1 overflow-hidden', p.className)} style={colorVs(oscuro)} aria-label={tr('pantalla-diferencias.editor.aria', { ruta: p.ruta })} role="group">
      <style>{CSS}</style>
      <div ref={caja} className="vs-dif absolute inset-y-0 left-0 right-[30px]" />
      {scroller && <Resumen scroller={scroller} vistas={vistas} />}
    </div>
  )
})
/**
 * La regla de resumen de la derecha (VS Code: overviewRulerFeature, 2 × 15 px): lo borrado a la izquierda, lo agregado a la
 * derecha, y el recuadro de lo que se ve, que se arrastra para moverse. Hace de barra de desplazamiento.
 */
function Resumen({ scroller, vistas }: { scroller: HTMLElement; vistas: RefObject<Docs | null> }) {
  const caja = useRef<HTMLDivElement>(null)
  const [, pintar] = useState(0)
  useEffect(() => {
    let cuadro = 0
    const otra = () => (cancelAnimationFrame(cuadro), (cuadro = requestAnimationFrame(() => pintar((n) => n + 1))))
    scroller.addEventListener('scroll', otra, { passive: true })
    const ro = new ResizeObserver(otra)
    ro.observe(scroller)
    if (scroller.firstElementChild) ro.observe(scroller.firstElementChild)
    const reloj = setInterval(otra, 1000)
    return () => (scroller.removeEventListener('scroll', otra), ro.disconnect(), clearInterval(reloj), cancelAnimationFrame(cuadro))
  }, [scroller])
  const v = vistas.current
  const H = caja.current?.clientHeight ?? scroller.clientHeight
  const total = Math.max(1, scroller.scrollHeight)
  const zonas: { top: number; alto: number; lado: 'a' | 'b' }[] = []
  if (v && scroller.isConnected) {
    const enA = v.a ?? null
    for (const c of getChunks(v.b.state)?.chunks ?? []) {
      const zona = (view: EditorView, desde: number, hasta: number, lado: 'a' | 'b') => {
        const d = view.state.doc
        if (hasta <= desde) return
        const t0 = view.lineBlockAt(Math.min(desde, d.length)).top
        const t1 = view.lineBlockAt(Math.min(hasta - 1, d.length)).bottom
        zonas.push({ top: (t0 / total) * H, alto: Math.max(2, ((t1 - t0) / total) * H), lado })
      }
      if (enA) zona(enA, c.fromA, c.toA, 'a')
      else if (c.toA > c.fromA) {
        // en línea lo borrado está dentro del mismo editor, justo antes del chunk
        const t = v.b.lineBlockAt(Math.min(c.fromB, v.b.state.doc.length)).top
        zonas.push({ top: (t / total) * H, alto: 3, lado: 'a' })
      }
      zona(v.b, c.fromB, c.toB, 'b')
    }
  }
  const sTop = (scroller.scrollTop / total) * H
  const sAlto = Math.max(10, (scroller.clientHeight / total) * H)
  const mover = (e: EventoMouse) => {
    if (e.button !== 0) return
    e.preventDefault()
    const r = caja.current!.getBoundingClientRect()
    const dentro = e.clientY - r.top >= sTop && e.clientY - r.top <= sTop + sAlto
    if (!dentro) scroller.scrollTop = ((e.clientY - r.top - sAlto / 2) / H) * total
    const y0 = e.clientY
    const s0 = scroller.scrollTop
    const arrastrar = (m: MouseEvent) => void (scroller.scrollTop = s0 + ((m.clientY - y0) / H) * total)
    const soltar = () => (window.removeEventListener('mousemove', arrastrar), window.removeEventListener('mouseup', soltar))
    window.addEventListener('mousemove', arrastrar)
    window.addEventListener('mouseup', soltar)
  }
  return (
    <div ref={caja} aria-hidden onMouseDown={mover} className="vs-resumen absolute inset-y-0 right-0 w-[30px]">
      {zonas.map((z, i) => <div key={i} className="absolute w-[15px]" style={{ top: z.top, height: z.alto, left: z.lado === 'a' ? 0 : 15, background: z.lado === 'a' ? 'var(--vs-resumen-sale)' : 'var(--vs-resumen-entra)' }} />)}
      <div className="vs-resumen-vista absolute inset-x-0" style={{ top: sTop, height: sAlto }} />
    </div>
  )
}

/** El cambio más chico que lleva de un texto a otro (lo igual al principio y al final no se toca: el cursor no salta). */
function cambioMinimo(a: string, b: string) {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  let j = 0
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  return { from: i, to: a.length - j, insert: b.slice(i, b.length - j) }
}

// ── La pestaña ──────────────────────────────────────────────────────────────────────────────────────────────────────
const leer = (k: string, si: boolean) => {
  try {
    const v = localStorage.getItem(k)
    return v === null ? si : v !== '0'
  } catch {
    return si
  }
}
const guardarPref = (k: string, v: boolean) => {
  try {
    localStorage.setItem(k, v ? '1' : '0')
  } catch {}
}
/** Preferencias de VS Code, en este computador: diffEditor.renderSideBySide, useInlineViewWhenSpaceIsLimited, hideUnchangedRegions. */
function usePref(clave: string, si: boolean) {
  const [v, setV] = useState(() => leer(clave, si))
  useEffect(() => {
    const otra = (e: StorageEvent) => e.key === clave && setV(leer(clave, si))
    window.addEventListener('storage', otra)
    return () => window.removeEventListener('storage', otra)
  }, [clave, si])
  return [v, (x: boolean) => (guardarPref(clave, x), setV(x))] as const
}

interface Archivo { huella: string; soloLectura: boolean }
/** Lo que pide la pestaña al motor (docs/scm/contrato.md: scm/diferencia). Si el motor todavía no tiene la ruta nueva, usa la vieja. */
export async function pedirDiferencia(app: string, q: QueDif): Promise<Diferencia> {
  const r = encodeURIComponent(q.ruta)
  const extra = q.lado === 'comparar' ? `desde=${encodeURIComponent(q.desde ?? '')}&hasta=${encodeURIComponent(q.hasta ?? '')}` : q.lado === 'commit' ? `commit=${encodeURIComponent(q.ref ?? '')}` : q.lado === 'punto' ? `punto=${encodeURIComponent(q.ref ?? '')}${q.contraCarpeta ? '&contraCarpeta=1' : ''}` : q.lado === 'stash' ? `stash=${encodeURIComponent(q.ref ?? '0')}` : `lado=${q.lado}`
  try {
    return await pedir<Diferencia>(`/apps/${app}/scm/diferencia?ruta=${r}&${extra}`)
  } catch (e) {
    if (q.lado !== 'arbol' && q.lado !== 'indice') throw e
    let v: { antes: string; despues: string; binario: boolean; grande: boolean; letra: string }
    try {
      v = await pedir(`/apps/${app}/diferencia?ruta=${r}${q.lado === 'indice' ? '&preparado=1' : ''}`)
    } catch {
      throw e
    }
    return {
      ruta: q.ruta, rutaOriginal: q.ruta, lado: q.lado, letra: (v.letra as Diferencia['letra']) ?? null, original: v.antes, modificado: v.despues, titulo: '', tituloOriginal: '', tituloModificado: '',
      existeOriginal: v.letra !== 'U' && v.letra !== 'A', existeModificado: v.letra !== 'D', binario: v.binario, grande: v.grande, mas: 0, menos: 0, bloques: [], huella: '',
    }
  }
}

/**
 * La pestaña de diferencias. `barra`: dónde van los botones (la barra de pestañas de Archivos, a la derecha, como VS Code);
 * sin ella van arriba del visor. `onSucio`: el punto de «sin guardar» de la pestaña. `alAbrir`: «Abrir archivo».
 */
export function EditorDiferencias({ app, clave, activo = true, barra, onSucio, alAbrir }: { app: string; clave: string; activo?: boolean; barra?: HTMLElement | null; onSucio?: (sucio: boolean) => void; alAbrir: (ruta: string) => void }) {
  const t = useT()
  const q = useMemo(() => deDiferencias(clave), [clave])
  const tituloAMedida = useDiferencias((s) => s.titulos[clave])
  const [d, setD] = useState<Diferencia | null>(null)
  const [archivo, setArchivo] = useState<Archivo | null>(null)
  const [error, setError] = useState('')
  const [texto, setTexto] = useState<string | null>(null)
  const [base, setBase] = useState<string | null>(null)
  const [afuera, setAfuera] = useState(false)
  const [ladoALado, setLadoALado] = usePref('puzel-diff-lado', true)
  const [autoEnLinea, setAutoEnLinea] = usePref('puzel-diff-auto', true)
  const [plegar, setPlegar] = usePref('puzel-diff-plegar', false)
  const [ancho, setAncho] = useState(0)
  const [menu, setMenu] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const visor = useRef<ApiVisor>(null)
  const ya = useRef({ d: null as Diferencia | null, archivo: null as Archivo | null, texto: null as string | null, base: null as string | null, enVuelo: false })
  ya.current = { ...ya.current, d, archivo, texto, base }

  const editable = !!q && q.lado === 'arbol' && !!d && d.existeModificado && !d.binario && !d.grande && !!archivo && !archivo.soloLectura
  const sucio = editable && texto !== null && base !== null && texto !== base
  useEffect(() => onSucio?.(sucio), [sucio, onSucio])

  /** Trae la diferencia (y, en el árbol de trabajo, la huella del archivo para guardar). Si hay algo sin guardar, no lo pisa. */
  const cargar = useCallback(async () => {
    if (!q) return
    try {
      const nd = await pedirDiferencia(app, q)
      const y = ya.current
      const igual = y.d && (nd.huella && y.d.huella ? nd.huella === y.d.huella : nd.original === y.d.original && nd.modificado === y.d.modificado)
      if (igual) return void setError('')
      let na: Archivo | null = null
      if (q.lado === 'arbol' && nd.existeModificado && !nd.binario && !nd.grande) na = await pedir<Archivo & { texto: string }>(`/apps/${app}/archivo?ruta=${encodeURIComponent(q.ruta)}`).then((x) => ({ huella: x.huella, soloLectura: x.soloLectura }), () => null)
      const sinGuardar = y.texto !== null && y.base !== null && y.texto !== y.base
      setError('')
      if (sinGuardar && y.d && nd.modificado !== y.base) {
        // cambió afuera mientras hay algo sin guardar: se avisa y se compara contra lo nuevo de la izquierda
        setAfuera(true)
        setD({ ...nd, modificado: y.texto! })
        if (na) setArchivo(na)
        return
      }
      setAfuera(false)
      setD(nd)
      setArchivo(na)
      if (!sinGuardar) (setBase(nd.modificado), setTexto(nd.modificado))
      else setBase(nd.modificado)
    } catch (e) {
      setError(textoDe(e))
    }
  }, [app, q])
  useEffect(() => {
    setD(null)
    setTexto(null)
    setBase(null)
    void cargar()
  }, [cargar])
  // como el editor: la pestaña que se ve mira cada 3 segundos si algo cambió (y al volver a la ventana)
  useEffect(() => {
    if (!activo || !q || q.lado === 'commit' || q.lado === 'comparar' || q.lado === 'stash' || (q.lado === 'punto' && !q.contraCarpeta)) return
    const mirar = () => document.visibilityState === 'visible' && !ya.current.enVuelo && void cargar()
    const reloj = setInterval(mirar, 3000)
    window.addEventListener('focus', mirar)
    const sin = alCambiarScm((x) => (!x.app || x.app === app) && mirar())
    return () => (clearInterval(reloj), window.removeEventListener('focus', mirar), sin())
  }, [activo, q, cargar, app])
  useEffect(() => {
    if (d && visor.current) visor.current.ponerTextos(d.original, ya.current.texto ?? d.modificado)
  }, [d])

  // en línea automático cuando no hay espacio (VS Code: renderSideBySideInlineBreakpoint)
  useLayoutEffect(() => {
    const el = caja.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => e && setAncho(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [d === null])
  const vista = vistaDiferencias({ ladoALado, autoEnLinea, ancho })

  /** Guarda lo de la derecha con el mismo mecanismo que el editor (escribir + huella). */
  const guardar = useCallback(async (): Promise<boolean> => {
    const y = ya.current
    if (!q || !y.archivo || y.archivo.soloLectura || y.texto === null || y.enVuelo) return false
    if (y.texto === y.base) return true
    y.enVuelo = true
    const enviado = y.texto
    try {
      const r = await pedir<{ compila: boolean; error: string; huella: string }>(`/apps/${app}/escribir`, { ruta: q.ruta, texto: enviado, huella: y.archivo.huella })
      setArchivo({ ...y.archivo, huella: r.huella })
      setBase(enviado)
      setAfuera(false)
      if (!r.compila) toast(t('pantalla-diferencias.estado.no_arma'))
      y.enVuelo = false
      ya.current.d = null
      await cargar()
      avisarScm({ app })
      return true
    } catch (e) {
      toast(textoDe(e))
      return false
    } finally {
      y.enVuelo = false
    }
  }, [app, q, cargar, t])

  const scm = !!d?.huella
  const acciones: AccionBloque[] = useMemo(() => {
    if (!q || !d || d.binario || d.grande) return []
    const titulo = (k: string) => `${t(`pantalla-diferencias.bloque.${k}`)}\n${t(`pantalla-diferencias.bloque.${k}_ayuda`)}`
    if (q.lado === 'arbol' && editable) return [{ id: 'revertir', icono: vista === 'lado' ? 'arrow-right' : 'discard', titulo: titulo('revertir') }, ...(scm ? [{ id: 'almacenar', icono: 'add', titulo: titulo('almacenar') }] : [])]
    if (q.lado === 'indice' && scm) return [{ id: 'quitar', icono: 'remove', titulo: titulo('quitar') }]
    return []
  }, [q, d, editable, vista, scm, t])

  const porBloque = useCallback(async (accion: string, tramo: Tramo, revertirAca: () => void) => {
    const y = ya.current
    if (!q || !y.d) return
    const sinGuardar = y.texto !== y.base
    try {
      if (accion === 'revertir') {
        // con algo sin guardar (o sin el motor nuevo) se revierte en lo que se ve y se guarda; si no, lo hace el motor (con punto de regreso)
        if (sinGuardar || !y.d.huella) {
          revertirAca()
          if (!sinGuardar) await new Promise((r) => setTimeout(r, 0)).then(() => guardar())
          return
        }
        await pedir(`/apps/${app}/scm/descartar-bloque`, { ruta: q.ruta, bloques: [tramo], huella: y.d.huella })
      } else if (accion === 'almacenar') {
        if (sinGuardar && !(await guardar())) return
        const fresca = ya.current.d ?? (await pedirDiferencia(app, q))
        await pedir(`/apps/${app}/scm/almacenar-bloque`, { ruta: q.ruta, bloques: [tramo], huella: fresca.huella })
      } else if (accion === 'quitar') {
        await pedir(`/apps/${app}/scm/quitar-bloque`, { ruta: q.ruta, bloques: [tramo], huella: y.d.huella })
      }
      ya.current.d = null
      await cargar()
      avisarScm({ app })
    } catch (e) {
      toast(textoDe(e))
      ya.current.d = null
      void cargar()
    }
  }, [app, q, cargar, guardar])

  // Alt+F5 / Mayús+Alt+F5 (workbench.action.compareEditor.nextChange / previousChange)
  useEffect(() => {
    if (!activo) return
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'F5' && e.altKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        visor.current?.ir(e.shiftKey ? -1 : 1)
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [activo])

  if (!q) return null
  const titulo = tituloDiferencias(q, t, tituloAMedida)
  const existe = !d || d.existeModificado
  const ayuda = (k: string, atajo?: string) => `${t(`pantalla-diferencias.barra.${k}`)}${atajo ? ` (${atajo})` : ''}\n${t(`pantalla-diferencias.barra.${k}_ayuda`)}`
  const botones = (
    <div role="toolbar" aria-label={t('pantalla-diferencias.barra.aria')} className="relative flex shrink-0 items-center gap-0.5 border-l bg-fondo px-1.5">
      {existe && <BotonVs icono="go-to-file" titulo={ayuda('abrir')} etiqueta={t('pantalla-diferencias.barra.abrir')} onClick={() => alAbrir(q.ruta)} />}
      <BotonVs icono="arrow-up" titulo={ayuda('anterior', `${t('pantalla-ajustes-2.ajustes.mayus')}+Alt+F5`)} etiqueta={t('pantalla-diferencias.barra.anterior')} onClick={() => visor.current?.ir(-1)} />
      <BotonVs icono="arrow-down" titulo={ayuda('siguiente', 'Alt+F5')} etiqueta={t('pantalla-diferencias.barra.siguiente')} onClick={() => visor.current?.ir(1)} />
      <BotonVs icono={plegar ? 'map-filled' : 'map'} titulo={ayuda('plegar')} etiqueta={t('pantalla-diferencias.barra.plegar')} activo={plegar} onClick={() => setPlegar(!plegar)} />
      <BotonVs icono={vista === 'lado' ? 'diff-single' : 'diff'} titulo={ayuda('vista')} etiqueta={t('pantalla-diferencias.barra.vista')} activo={vista === 'linea'} onClick={() => {
        if (vista === 'lado') return setLadoALado(false)
        // en línea por elección o por falta de espacio: vuelve a lado a lado (y deja de cambiar solo si era por el ancho)
        if (!ladoALado) setLadoALado(true)
        else setAutoEnLinea(false)
      }} />
      <BotonVs icono="ellipsis" titulo={t('pantalla-diferencias.barra.mas')} etiqueta={t('pantalla-diferencias.barra.mas')} expandido={menu} onClick={() => setMenu((m) => !m)} />
      {menu && (
        <Menu cerrar={() => setMenu(false)}>
          <ItemMenu marcado={!ladoALado} onClick={() => setLadoALado(!ladoALado)}>{t('pantalla-diferencias.menu.vista_alineada')}</ItemMenu>
          <ItemMenu marcado={autoEnLinea} titulo={t('pantalla-diferencias.menu.auto_en_linea_ayuda')} onClick={() => setAutoEnLinea(!autoEnLinea)}>{t('pantalla-diferencias.menu.auto_en_linea')}</ItemMenu>
          <ItemMenu marcado={plegar} titulo={t('pantalla-diferencias.barra.plegar_ayuda')} onClick={() => setPlegar(!plegar)}>{t('pantalla-diferencias.barra.plegar')}</ItemMenu>
          {(q.lado === 'arbol' || q.lado === 'indice') && <div role="separator" className="mx-2 my-1 h-px bg-border" />}
          {q.lado === 'arbol' && (
            <ItemMenu titulo={t('pantalla-diferencias.menu.almacenar_ayuda')} onClick={async () => {
              if (sucio && !(await guardar())) return
              await pedir(`/apps/${app}/scm/almacenar`, { rutas: [q.ruta] }).catch(() => pedir(`/apps/${app}/preparar`, { rutas: [q.ruta] })).then(() => (avisarScm({ app }), void cargar()), (e) => toast(textoDe(e)))
            }}>{t('pantalla-diferencias.menu.almacenar')}</ItemMenu>
          )}
          {q.lado === 'indice' && (
            <ItemMenu titulo={t('pantalla-diferencias.menu.quitar_ayuda')} onClick={() => void pedir(`/apps/${app}/scm/quitar`, { rutas: [q.ruta] }).catch(() => pedir(`/apps/${app}/quitar`, { rutas: [q.ruta] })).then(() => (avisarScm({ app }), void cargar()), (e) => toast(textoDe(e)))}>{t('pantalla-diferencias.menu.quitar')}</ItemMenu>
          )}
        </Menu>
      )}
    </div>
  )

  let cuerpo: ReactNode
  if (error && !d) cuerpo = <Mensaje>{/no está en la lista|no tiene cambios/i.test(error) ? t('pantalla-diferencias.estado.sin_cambios') : error}</Mensaje>
  else if (!d || texto === null) cuerpo = <Espera />
  else if (d.binario) cuerpo = <Mensaje>{t('pantalla-diferencias.estado.binario')}</Mensaje>
  else if (d.grande) cuerpo = <Mensaje>{t('pantalla-diferencias.estado.grande')}</Mensaje>
  else
    cuerpo = (
      <VisorDiferencias
        ref={visor}
        original={d.original}
        modificado={texto}
        ruta={q.ruta}
        tituloOriginal={d.tituloOriginal || titulo}
        tituloModificado={d.tituloModificado || titulo}
        editable={editable}
        vista={vista}
        plegar={plegar}
        acciones={acciones}
        alBloque={(a, tm, aca) => void porBloque(a, tm, aca)}
        onCambio={setTexto}
      />
    )
  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onKeyDownCapture={(e) => {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
          e.preventDefault()
          void guardar()
        }
      }}
    >
      {barra ? (activo ? createPortal(botones, barra) : null) : <div className="flex h-9 shrink-0 items-stretch justify-end border-b bg-fondo">{botones}</div>}
      {afuera && <div role="status" className="border-b border-aviso/60 bg-aviso/10 px-4 py-1.5 text-sm">{t('pantalla-diferencias.estado.cambio_afuera')}</div>}
      <div ref={caja} className="flex min-h-0 flex-1 flex-col">{cuerpo}</div>
    </div>
  )
}

const Mensaje = ({ children }: { children: ReactNode }) => <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{children}</div>

/** Un botón de la barra del editor, como los de VS Code: 22 px, ícono de 16 px, esquinas de 5 px. */
function BotonVs({ icono, titulo, etiqueta, onClick, activo, expandido }: { icono: string; titulo: string; etiqueta: string; onClick: () => void; activo?: boolean; expandido?: boolean }) {
  return (
    <button
      type="button"
      title={titulo}
      aria-label={etiqueta}
      aria-pressed={activo}
      aria-expanded={expandido}
      aria-haspopup={expandido !== undefined ? 'menu' : undefined}
      onClick={onClick}
      className={cn('grid size-[22px] cursor-pointer place-items-center rounded-[5px] text-foreground/80 hover:bg-[var(--vs-hover)] hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring', activo && 'bg-[var(--vs-hover)]')}
      style={{ '--vs-hover': 'color-mix(in srgb, var(--foreground) 12%, transparent)' } as CSSProperties}
    >
      <span className={`codicon codicon-${icono} text-[16px]`} aria-hidden />
    </button>
  )
}
function Menu({ children, cerrar }: { children: ReactNode; cerrar: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fuera = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest?.('[aria-haspopup="menu"]') && cerrar()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    window.addEventListener('mousedown', fuera)
    window.addEventListener('keydown', esc)
    ref.current?.querySelector<HTMLElement>('[role="menuitemcheckbox"],[role="menuitem"]')?.focus()
    return () => (window.removeEventListener('mousedown', fuera), window.removeEventListener('keydown', esc))
  }, [cerrar])
  return (
    <div
      ref={ref}
      role="menu"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        const xs = [...(ref.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
        const i = xs.indexOf(document.activeElement as HTMLElement)
        xs[(i + (e.key === 'ArrowDown' ? 1 : -1) + xs.length) % xs.length]?.focus()
      }}
      onClick={() => cerrar()}
      className="absolute top-full right-1 z-50 mt-1 min-w-[260px] rounded-md border bg-popover py-1 text-[13px] text-popover-foreground shadow-lg"
    >
      {children}
    </div>
  )
}
function ItemMenu({ children, onClick, marcado, titulo }: { children: ReactNode; onClick: () => void; marcado?: boolean; titulo?: string }) {
  return (
    <button
      type="button"
      role={marcado === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={marcado}
      title={titulo}
      onClick={onClick}
      className="flex h-[26px] w-full cursor-pointer items-center gap-2 px-2 text-left whitespace-nowrap outline-none hover:bg-accent focus-visible:bg-accent"
    >
      <span className={cn('codicon codicon-check w-4 text-[14px]', !marcado && 'invisible')} aria-hidden />
      {children}
    </button>
  )
}
