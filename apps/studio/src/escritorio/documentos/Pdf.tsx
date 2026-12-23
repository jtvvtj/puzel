/** Un PDF, solo para mirar: las páginas una bajo otra, dibujadas cuando están por verse. No ejecuta nada del archivo ni abre sus enlaces. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist'
import { MoveHorizontal, ZoomIn, ZoomOut } from '@/components/icons'
import { Espera } from '@/components/piezas-ui'
import { Button } from '@/components/ui'
import { useT } from '@/lib/idioma'
import { abrirPdf } from './pdf-datos'
import { MuyGrande } from './zip'
import { colocar, laQueSeVe, MAYOR, type Medida, MENOR, nitidez, paginaEn, paso, SEPARA } from './pdf-medidas'

/** Un punto de PDF son 1/72 de pulgada; un píxel, 1/96. */
const PUNTO = 96 / 72
const A4: Medida = { ancho: 794, alto: 1123 }
const TANDA = 100
type Estado = { doc: PDFDocumentProxy; medidas: Medida[] } | 'abriendo' | 'danado' | 'muy_grande' | 'con_clave'

export default function Pdf({ datos, nombre }: { datos: Uint8Array; nombre: string }) {
  const tr = useT()
  const [estado, setEstado] = useState<Estado>('abriendo')
  useEffect(() => {
    let vivo = true
    setEstado('abriendo')
    const tarea = abrirPdf(datos)
    const abrir = async () => {
      const doc = await tarea.promise
      if (!doc.numPages) throw new Error('pdf: 0')
      // uno hecho con mala intención dice tener millones de páginas
      if (doc.numPages > 10_000) throw new MuyGrande()
      const medir = async (n: number) => {
        const v = (await doc.getPage(n)).getViewport({ scale: PUNTO })
        return { ancho: v.width, alto: v.height }
      }
      const primera = await medir(1).catch(() => A4)
      // mientras se miden todas, cada una ocupa lo que la primera
      const medidas = Array.from({ length: doc.numPages }, () => primera)
      for (let i = 0; i < medidas.length && vivo; i += TANDA) {
        const tanda = await Promise.all(medidas.slice(i, i + TANDA).map((_, j) => medir(i + j + 1).catch(() => primera)))
        medidas.splice(i, tanda.length, ...tanda)
        if (vivo) setEstado({ doc, medidas: [...medidas] })
      }
    }
    abrir().catch((e: unknown) => vivo && setEstado((e as Error)?.name === 'PasswordException' ? 'con_clave' : e instanceof MuyGrande ? 'muy_grande' : 'danado'))
    return () => {
      vivo = false
      void tarea.destroy().catch(() => {})
    }
  }, [datos])

  if (estado === 'abriendo') return <Espera>{tr('pantalla-documentos.abriendo')}</Espera>
  if (typeof estado === 'string') return <div role="alert" className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{tr(`pantalla-documentos.${estado}`)}</div>
  return <Paginas {...estado} nombre={nombre} />
}

/** El punto del documento que no se mueve al cambiar el tamaño: en la página `i`, a la fracción `f` de su alto; en la pantalla, en (`x`, `y`). */
interface Ancla { i: number; f: number; fx: number; x: number; y: number }

function Paginas({ doc, medidas, nombre }: { doc: PDFDocumentProxy; medidas: Medida[]; nombre: string }) {
  const tr = useT()
  const area = useRef<HTMLDivElement>(null)
  const [caja, setCaja] = useState({ ancho: 0, alto: 0 })
  const [elegida, setElegida] = useState<number | null>(null) // null: ajustada al ancho
  const [ancla, setAncla] = useState<Ancla>({ i: 0, f: 0, fx: 0, x: 0, y: SEPARA })
  const anchoMayor = useMemo(() => medidas.reduce((a, m) => Math.max(a, m.ancho), 1), [medidas])
  const escala = elegida ?? Math.min(MAYOR, Math.max(1, caja.ancho - 2 * SEPARA) / anchoMayor)
  const lugar = useMemo(() => colocar(medidas, escala), [medidas, escala])
  const ancho = Math.max(caja.ancho, lugar.anchoMayor + 2 * SEPARA)
  const top = Math.max(0, Math.min(lugar.arriba[ancla.i]! + ancla.f * medidas[ancla.i]!.alto * escala - ancla.y, lugar.total - caja.alto))

  // una pestaña escondida mide 0: se conserva el ancho y no se dibuja nada
  useLayoutEffect(() => {
    const el = area.current!
    const medir = () => setCaja((c) => ({ ancho: el.clientWidth || c.ancho, alto: el.clientHeight }))
    medir()
    const o = new ResizeObserver(medir)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  // al cambiar el tamaño o llegar las medidas, lo que se estaba mirando sigue en su sitio
  const donde = useRef({ top, izquierda: 0 })
  donde.current = { top, izquierda: ancla.fx * ancho - ancla.x }
  useLayoutEffect(() => {
    if (!caja.alto) return
    area.current!.scrollTop = donde.current.top
    area.current!.scrollLeft = donde.current.izquierda
  }, [lugar, ancho, caja.alto])

  const anclar = (x: number, y: number) => {
    const el = area.current!
    const i = paginaEn(lugar.arriba, el.scrollTop + y)
    setAncla({ i, f: (el.scrollTop + y - lugar.arriba[i]!) / (medidas[i]!.alto * escala), fx: (el.scrollLeft + x) / ancho, x, y })
  }
  const ponerEscala = (e: number | null, x = caja.ancho / 2, y = caja.alto / 2) => {
    anclar(x, y)
    setElegida(e === null ? null : Math.min(MAYOR, Math.max(MENOR, e)))
  }
  // Ctrl+rueda, sobre el punto que señala el ratón (React no deja frenar la rueda: se escucha a mano)
  const rueda = useRef<(e: WheelEvent) => void>(() => {})
  rueda.current = (e) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const r = area.current!.getBoundingClientRect()
    ponerEscala(escala * Math.exp(-Math.max(-20, Math.min(20, e.deltaY * (e.deltaMode ? 20 : 1))) / 100), e.clientX - r.left, e.clientY - r.top)
  }
  useEffect(() => {
    const el = area.current!
    const f = (e: WheelEvent) => rueda.current(e)
    el.addEventListener('wheel', f, { passive: false })
    return () => el.removeEventListener('wheel', f)
  }, [])

  // se dibuja lo que se ve y media pantalla más para cada lado
  const cerca: number[] = []
  if (caja.alto) for (let i = paginaEn(lugar.arriba, top - caja.alto / 2); i < medidas.length && lugar.arriba[i]! < top + caja.alto * 1.5; i++) cerca.push(i)
  const total = medidas.length
  const actual = laQueSeVe(lugar.arriba, medidas, escala, top, caja.alto)
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-1 bg-card px-4 text-[13px] text-muted-foreground">
        <span className="mr-auto tabular-nums">{tr('pantalla-documentos.pagina', { n: actual + 1, total })}</span>
        <Button variant="ghost" size="icon-sm" className="size-7" disabled={escala <= MENOR} aria-label={tr('pantalla-documentos.alejar')} title={tr('pantalla-documentos.alejar')} onClick={() => ponerEscala(paso(escala, false))}><ZoomOut /></Button>
        <span className="w-12 text-center tabular-nums">{Math.round(escala * 100)} %</span>
        <Button variant="ghost" size="icon-sm" className="size-7" disabled={escala >= MAYOR} aria-label={tr('pantalla-documentos.acercar')} title={tr('pantalla-documentos.acercar')} onClick={() => ponerEscala(paso(escala, true))}><ZoomIn /></Button>
        <Button variant="ghost" size="icon-sm" className="size-7 aria-pressed:text-foreground" aria-pressed={elegida === null} aria-label={tr('pantalla-documentos.al_ancho')} title={tr('pantalla-documentos.al_ancho')} onClick={() => ponerEscala(null)}><MoveHorizontal /></Button>
      </div>
      <div
        ref={area}
        tabIndex={0}
        role="region"
        aria-label={nombre}
        onScroll={() => area.current!.clientHeight && anclar(0, 0)}
        className="min-h-0 flex-1 overflow-auto bg-fondo [overflow-anchor:none] [scrollbar-gutter:stable] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
      >
        <div className="relative" style={{ width: ancho, height: lugar.total }}>
          {cerca.map((i) => {
            const w = medidas[i]!.ancho * escala
            return <Hoja key={i} doc={doc} n={i + 1} escala={escala} titulo={tr('pantalla-documentos.pagina', { n: i + 1, total })} lugar={{ top: lugar.arriba[i]!, left: (ancho - w) / 2, width: w, height: medidas[i]!.alto * escala }} />
          })}
        </div>
      </div>
    </div>
  )
}

/** Suelta ya la memoria de un canvas, sin esperar al navegador. */
const soltar = (c: Element | null | undefined) => c instanceof HTMLCanvasElement && (c.width = c.height = 0)

function Hoja({ doc, n, escala, titulo, lugar }: { doc: PDFDocumentProxy; n: number; escala: number; titulo: string; lugar: { top: number; left: number; width: number; height: number } }) {
  const tr = useT()
  const caja = useRef<HTMLDivElement>(null)
  const [mala, setMala] = useState(false)
  useEffect(() => {
    let vivo = true
    let hoja: PDFPageProxy | undefined
    let dibujo: RenderTask | undefined
    const canvas = document.createElement('canvas')
    canvas.className = 'size-full'
    const dibujar = async () => {
      hoja = await doc.getPage(n)
      if (!vivo) return
      const v = hoja.getViewport({ scale: escala * PUNTO })
      const viewport = hoja.getViewport({ scale: escala * PUNTO * nitidez(v.width, v.height, devicePixelRatio) })
      canvas.width = Math.max(1, Math.round(viewport.width))
      canvas.height = Math.max(1, Math.round(viewport.height))
      dibujo = hoja.render({ canvas, viewport })
      await dibujo.promise
      if (!vivo) return
      // el de antes se ve, estirado, hasta que el nuevo está listo
      soltar(caja.current!.firstElementChild)
      caja.current!.replaceChildren(canvas)
      setMala(false)
    }
    // al pasar rápido no se alcanza a empezar
    const reloj = setTimeout(() => void dibujar().catch(() => vivo && setMala(true)), 80)
    return () => {
      vivo = false
      clearTimeout(reloj)
      dibujo?.cancel()
      hoja?.cleanup()
      if (!canvas.isConnected) soltar(canvas)
    }
  }, [doc, n, escala])
  useEffect(() => {
    const el = caja.current
    return () => void soltar(el?.firstElementChild)
  }, [])
  return (
    <div role="img" aria-label={titulo} className="absolute bg-white" style={lugar}>
      <div ref={caja} className="size-full" />
      {mala && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-neutral-600">{tr('pantalla-documentos.danado')}</p>}
    </div>
  )
}
