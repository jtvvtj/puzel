/**
 * Mesa de trabajo del canvas libre: dibuja los elementos en su posición y maneja mover, redimensionar, guías con imán
 * (a los bordes y centros de la mesa y de los demás elementos), selección por clic/Shift/recuadro, edición de texto
 * con doble clic y soltar componentes del libro o imágenes desde el escritorio.
 */
import { memo, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { ImagePlus } from '@/components/icons'
import { PreviewFrame } from '@/components/PreviewFrame'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { DEVICES, contentBottom, fuenteCss, type FreeDoc, type FreeEl } from './model'

type Rect = { x: number; y: number; w: number; h: number }
type Guides = { v: number[]; h: number[] }
type Next = FreeDoc | ((d: FreeDoc) => FreeDoc)

export const ITEM_MIME = 'application/x-puzel-item'

/** Ajuste a guías: el borde/centro más cercano dentro de `tol` px. */
export function snapRect(r: Rect, others: Rect[], W: number, tol: number, edges: { x: number[]; y: number[] } = { x: [r.x, r.x + r.w / 2, r.x + r.w], y: [r.y, r.y + r.h / 2, r.y + r.h] }) {
  const tx = [0, W / 2, W, ...others.flatMap((o) => [o.x, o.x + o.w / 2, o.x + o.w])]
  const ty = [0, ...others.flatMap((o) => [o.y, o.y + o.h / 2, o.y + o.h])]
  const best = (lines: number[], targets: number[]) => {
    let d = Infinity
    let t = 0
    for (const l of lines)
      for (const g of targets) {
        const diff = g - l
        if (Math.abs(diff) < Math.abs(d)) ((d = diff), (t = g))
      }
    return Math.abs(d) <= tol ? { d, t } : null
  }
  const bx = edges.x.length ? best(edges.x, tx) : null
  const by = edges.y.length ? best(edges.y, ty) : null
  return { dx: bx?.d ?? 0, dy: by?.d ?? 0, guides: { v: bx ? [bx.t] : [], h: by ? [by.t] : [] } }
}

const bboxOf = (els: Rect[]): Rect => {
  const x = Math.min(...els.map((e) => e.x))
  const y = Math.min(...els.map((e) => e.y))
  return { x, y, w: Math.max(...els.map((e) => e.x + e.w)) - x, h: Math.max(...els.map((e) => e.y + e.h)) - y }
}
const hits = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const grow = (d: FreeDoc): FreeDoc => {
  const h = contentBottom(d)
  return h > d.height ? { ...d, height: h } : d
}

type Props = {
  doc: FreeDoc
  sel: string[]
  setSel: (ids: string[]) => void
  scale: number
  set: (n: Next) => void
  commit: (n?: Next) => void
  onDropItem: (id: string, x: number, y: number) => void
  onDropFiles: (files: File[], x: number, y: number) => void
  onPickImage: (id: string) => void
}

const DIRS = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
type Dir = (typeof DIRS)[number]

export function FreeStage({ doc, sel, setSel, scale, set, commit, onDropItem, onDropFiles, onPickImage }: Props) {
  const W = DEVICES[doc.device].width
  const board = useRef<HTMLDivElement>(null)
  const [guides, setGuides] = useState<Guides>({ v: [], h: [] })
  const [marquee, setMarquee] = useState<Rect | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [dropOver, setDropOver] = useState(false)

  const toDoc = (cx: number, cy: number) => {
    const r = board.current!.getBoundingClientRect()
    return { x: (cx - r.left) / scale, y: (cy - r.top) / scale }
  }

  const track = (onMove: (e: PointerEvent) => void, onUp: () => void) => {
    const up = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      onUp()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  /* ── mover ── */
  const startMove = (e: RPointerEvent, el: FreeEl) => {
    if (e.button !== 0 || editing === el.id) return
    e.stopPropagation()
    if (e.shiftKey) {
      setSel(sel.includes(el.id) ? sel.filter((x) => x !== el.id) : [...sel, el.id])
      return
    }
    const ids = sel.includes(el.id) ? sel : [el.id]
    setSel(ids)
    const start = toDoc(e.clientX, e.clientY)
    const orig = new Map(doc.elements.filter((x) => ids.includes(x.id)).map((x) => [x.id, { x: x.x, y: x.y }]))
    const others = doc.elements.filter((x) => !ids.includes(x.id))
    const bb0 = bboxOf(doc.elements.filter((x) => ids.includes(x.id)))
    let moved = false
    track(
      (ev) => {
        const p = toDoc(ev.clientX, ev.clientY)
        let dx = p.x - start.x
        let dy = p.y - start.y
        if (!moved && Math.hypot(dx, dy) * scale < 3) return
        moved = true
        if (!ev.altKey) {
          const s = snapRect({ ...bb0, x: bb0.x + dx, y: bb0.y + dy }, others, W, 6 / scale)
          dx += s.dx
          dy += s.dy
          setGuides(s.guides)
        } else setGuides({ v: [], h: [] })
        set((d) => ({ ...d, elements: d.elements.map((x) => (orig.has(x.id) ? { ...x, x: Math.round(orig.get(x.id)!.x + dx), y: Math.round(orig.get(x.id)!.y + dy) } : x)) }))
      },
      () => {
        setGuides({ v: [], h: [] })
        if (moved) commit(grow)
      },
    )
  }

  /* ── redimensionar ── */
  const startResize = (e: RPointerEvent, el: FreeEl, dir: Dir) => {
    e.stopPropagation()
    e.preventDefault()
    const start = toDoc(e.clientX, e.clientY)
    const o = { x: el.x, y: el.y, w: el.w, h: el.h }
    const others = doc.elements.filter((x) => x.id !== el.id)
    const keepRatio = el.type === 'image' && dir.length === 2
    track(
      (ev) => {
        const p = toDoc(ev.clientX, ev.clientY)
        const dx = p.x - start.x
        const dy = p.y - start.y
        let { x, y, w, h } = o
        if (dir.includes('e')) w = o.w + dx
        if (dir.includes('w')) ((x = o.x + dx), (w = o.w - dx))
        if (dir.includes('s')) h = o.h + dy
        if (dir.includes('n')) ((y = o.y + dy), (h = o.h - dy))
        if (keepRatio || (ev.shiftKey && dir.length === 2)) {
          const k = Math.max(w / o.w, h / o.h)
          const nw = o.w * k
          const nh = o.h * k
          if (dir.includes('w')) x = o.x + o.w - nw
          if (dir.includes('n')) y = o.y + o.h - nh
          ;((w = nw), (h = nh))
        }
        if (!ev.altKey) {
          const s = snapRect({ x, y, w, h }, others, W, 6 / scale, { x: dir.includes('e') ? [x + w] : dir.includes('w') ? [x] : [], y: dir.includes('s') ? [y + h] : dir.includes('n') ? [y] : [] })
          if (dir.includes('e')) w += s.dx
          if (dir.includes('w')) ((x += s.dx), (w -= s.dx))
          if (dir.includes('s')) h += s.dy
          if (dir.includes('n')) ((y += s.dy), (h -= s.dy))
          setGuides(s.guides)
        }
        w = Math.max(16, w)
        h = Math.max(16, h)
        set((d) => ({ ...d, elements: d.elements.map((z) => (z.id === el.id ? { ...z, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) } : z)) }))
      },
      () => {
        setGuides({ v: [], h: [] })
        commit(grow)
      },
    )
  }

  /* ── selección por recuadro ── */
  const startMarquee = (e: RPointerEvent) => {
    if (e.button !== 0) return
    setEditing(null)
    const a = toDoc(e.clientX, e.clientY)
    const base = e.shiftKey ? sel : []
    if (!e.shiftKey) setSel([])
    track(
      (ev) => {
        const b = toDoc(ev.clientX, ev.clientY)
        const r = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
        setMarquee(r)
        setSel([...new Set([...base, ...doc.elements.filter((el) => hits(el, r)).map((el) => el.id)])])
      },
      () => setMarquee(null),
    )
  }

  const single = sel.length === 1 ? doc.elements.find((e) => e.id === sel[0]) : undefined
  const multi = sel.length > 1 ? bboxOf(doc.elements.filter((e) => sel.includes(e.id))) : null
  const line = 1.5 / scale

  return (
    <div
      className="relative mx-auto shadow-[0_20px_60px_-20px_rgb(0_0_0/0.35)] ring-1 ring-black/5"
      style={{ width: W * scale, height: doc.height * scale }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes(ITEM_MIME) || e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setDropOver(true)
        }
      }}
      onDragLeave={() => setDropOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDropOver(false)
        const p = toDoc(e.clientX, e.clientY)
        const item = e.dataTransfer.getData(ITEM_MIME)
        if (item) onDropItem(item, p.x, p.y)
        else if (e.dataTransfer.files.length) onDropFiles([...e.dataTransfer.files], p.x, p.y)
      }}
    >
      <div
        ref={board}
        data-free-board
        className={cn('absolute top-0 left-0 origin-top-left overflow-hidden', dropOver && 'outline-2 outline-offset-4 outline-primary')}
        style={{ width: W, height: doc.height, transform: `scale(${scale})`, background: doc.background }}
        onPointerDown={startMarquee}
      >
        {doc.elements.map((el) => (
          <ElView
            key={el.id}
            el={el}
            selected={sel.includes(el.id)}
            editing={editing === el.id}
            onPointerDown={(e) => startMove(e, el)}
            onDoubleClick={() => (el.type === 'text' ? setEditing(el.id) : el.type === 'image' && !el.props.src ? onPickImage(el.id) : undefined)}
            onTextDone={(text) => {
              setEditing(null)
              if (text !== el.props.text) commit((d) => ({ ...d, elements: d.elements.map((x) => (x.id === el.id ? { ...x, props: { ...x.props, text } } : x)) }))
            }}
            onMeasure={(h) => set((d) => ({ ...d, elements: d.elements.map((x) => (x.id === el.id ? { ...x, h } : x)) }))}
            onPickImage={() => onPickImage(el.id)}
          />
        ))}

        {/* selección */}
        {single && !editing && (
          <div className="pointer-events-none absolute" style={{ left: single.x, top: single.y, width: single.w, height: single.h, outline: `${line}px solid var(--color-primary)` }}>
            {(single.type === 'text' ? (['e', 'w'] as Dir[]) : DIRS).map((d) => (
              <span
                key={d}
                data-handle={d}
                onPointerDown={(e) => startResize(e, single, d)}
                className="pointer-events-auto absolute rounded-[2px] border-primary bg-white"
                style={{
                  width: 10 / scale,
                  height: 10 / scale,
                  borderWidth: line,
                  left: d.includes('w') ? -5 / scale : d.includes('e') ? `calc(100% - ${5 / scale}px)` : `calc(50% - ${5 / scale}px)`,
                  top: d.includes('n') ? -5 / scale : d.includes('s') ? `calc(100% - ${5 / scale}px)` : `calc(50% - ${5 / scale}px)`,
                  cursor: `${d}-resize`,
                }}
              />
            ))}
          </div>
        )}
        {multi && <div className="pointer-events-none absolute" style={{ left: multi.x, top: multi.y, width: multi.w, height: multi.h, outline: `${line}px dashed var(--color-primary)` }} />}

        {/* guías */}
        {guides.v.map((x) => (
          <div key={`v${x}`} className="pointer-events-none absolute top-0 bottom-0 bg-fuchsia-500" style={{ left: x, width: 1 / scale }} />
        ))}
        {guides.h.map((y) => (
          <div key={`h${y}`} className="pointer-events-none absolute right-0 left-0 bg-fuchsia-500" style={{ top: y, height: 1 / scale }} />
        ))}
        {marquee && <div className="pointer-events-none absolute border border-primary bg-primary/10" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, borderWidth: line }} />}
      </div>
    </div>
  )
}

/* ───────────── un elemento ───────────── */

type ElProps = {
  el: FreeEl
  selected: boolean
  editing: boolean
  onPointerDown: (e: RPointerEvent) => void
  onDoubleClick: () => void
  onTextDone: (text: string) => void
  onMeasure: (h: number) => void
  onPickImage: () => void
}

const ElView = memo(function ElView({ el, selected, editing, onPointerDown, onDoubleClick, onTextDone, onMeasure, onPickImage }: ElProps) {
  const t = useT()
  const p = el.props
  const textRef = useRef<HTMLDivElement>(null)

  // el alto de un texto lo decide su contenido
  useLayoutEffect(() => {
    if (el.type !== 'text' || !textRef.current) return
    const h = Math.ceil(textRef.current.scrollHeight)
    if (Math.abs(h - el.h) > 1) onMeasure(h)
  })
  useLayoutEffect(() => {
    if (!editing || !textRef.current) return
    const n = textRef.current
    n.focus()
    const r = document.createRange()
    r.selectNodeContents(n)
    const s = window.getSelection()
    s?.removeAllRanges()
    s?.addRange(r)
  }, [editing])

  let inner: React.ReactNode = null
  switch (el.type) {
    case 'text':
      inner = (
        <div
          ref={textRef}
          contentEditable={editing ? 'plaintext-only' : false}
          suppressContentEditableWarning
          spellCheck={editing}
          onBlur={(e) => editing && onTextDone(e.currentTarget.innerText.replace(/\n$/, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur()
          }}
          className={cn('w-full outline-none', editing && 'cursor-text')}
          style={{ fontFamily: fuenteCss(p.font) || undefined, fontSize: Number(p.size), fontWeight: Number(p.weight), color: String(p.color), textAlign: p.align as 'left', lineHeight: Number(p.size) >= 28 ? 1.15 : 1.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
        >
          {String(p.text ?? '')}
        </div>
      )
      break
    case 'image':
      inner = p.src ? (
        <img src={String(p.src)} alt={String(p.alt ?? '')} draggable={false} className="size-full" style={{ objectFit: p.fit === 'contain' ? 'contain' : 'cover', borderRadius: Number(p.radius) }} />
      ) : (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onPickImage}
          className="puzel-dots grid size-full place-items-center rounded-[inherit] border-2 border-dashed border-zinc-300 text-zinc-500 hover:border-primary hover:text-enlace"
          style={{ borderRadius: Number(p.radius) }}
        >
          <span className="flex flex-col items-center gap-2 text-sm font-medium">
            <ImagePlus className="size-8" /> {t('pantalla-lienzo.comun.subir_imagen')}
          </span>
        </button>
      )
      break
    case 'shape':
      inner = <div className="size-full" style={{ background: String(p.fill), borderRadius: Number(p.radius) }} />
      break
    case 'button':
      inner = (
        <div className="grid size-full place-items-center font-semibold" style={{ fontFamily: fuenteCss(p.font) || undefined, background: String(p.background), color: String(p.color), fontSize: Number(p.size), borderRadius: Number(p.radius) }}>
          {String(p.label ?? '')}
        </div>
      )
      break
    case 'component':
      inner = (
        <div className="size-full overflow-hidden">
          <PreviewFrame id={String(p.item)} mode="component" props={p.props as Record<string, unknown>} width={el.w} height={el.h} lazy={false} decorative />
        </div>
      )
  }

  return (
    <div
      data-el={el.id}
      data-type={el.type}
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      className={cn('absolute touch-none select-none', !selected && 'hover:outline hover:outline-1 hover:outline-primary/50', editing ? 'cursor-text select-text' : 'cursor-move')}
      style={{ left: el.x, top: el.y, width: el.w, height: el.type === 'text' ? 'auto' : el.h }}
    >
      {inner}
    </div>
  )
})
