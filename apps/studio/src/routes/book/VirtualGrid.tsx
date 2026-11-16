/**
 * Grilla virtualizada por filas: con 1500+ tarjetas solo existen en el DOM las filas visibles
 * (+ un margen). El número de columnas sale del ancho real del contenedor.
 * Navegación con flechas entre tarjetas (Inicio/Fin incluidos), haciendo scroll si hace falta.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

type Props<T> = {
  items: T[]
  getKey: (item: T) => string
  renderItem: (item: T, index: number) => ReactNode
  scrollRef: RefObject<HTMLElement | null>
  rowHeight: number
  minColumnWidth?: number
  gap?: number
  overscan?: number
  label: string
}

export function VirtualGrid<T>({ items, getKey, renderItem, scrollRef, rowHeight, minColumnWidth = 264, gap = 16, overscan = 3, label }: Props<T>) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [win, setWin] = useState({ start: 0, end: 4 })
  const pendingFocus = useRef<number | null>(null)

  const cols = Math.max(1, Math.floor((width + gap) / (minColumnWidth + gap)))
  const rows = Math.ceil(items.length / cols)
  const stride = rowHeight + gap
  const total = rows ? rows * stride - gap : 0

  useLayoutEffect(() => {
    const el = gridRef.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver(([e]) => e && setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const offsetTop = useCallback(() => {
    const sc = scrollRef.current
    const g = gridRef.current
    if (!sc || !g) return 0
    return g.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop
  }, [scrollRef])

  const measure = useCallback(() => {
    const sc = scrollRef.current
    if (!sc) return
    const top = sc.scrollTop - offsetTop()
    const start = Math.max(0, Math.floor(top / stride) - overscan)
    const end = Math.min(rows, Math.ceil((top + sc.clientHeight) / stride) + overscan)
    setWin((w) => (w.start === start && w.end === end ? w : { start, end }))
  }, [scrollRef, offsetTop, stride, overscan, rows])

  useLayoutEffect(measure, [measure, width, items.length])
  useEffect(() => {
    const sc = scrollRef.current
    if (!sc) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    sc.addEventListener('scroll', on, { passive: true })
    const ro = new ResizeObserver(on)
    ro.observe(sc)
    return () => {
      cancelAnimationFrame(raf)
      sc.removeEventListener('scroll', on)
      ro.disconnect()
    }
  }, [scrollRef, measure])

  // enfocar la tarjeta pendiente cuando su fila ya está montada
  useEffect(() => {
    const k = pendingFocus.current
    if (k == null) return
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-card-index="${k}"] a`)
    if (el) {
      pendingFocus.current = null
      el.focus({ preventScroll: true })
    }
  })

  const focusIndex = (k: number) => {
    const sc = scrollRef.current
    if (!sc) return
    const row = Math.floor(k / cols)
    const rowTop = offsetTop() + row * stride
    const pad = 80
    if (rowTop < sc.scrollTop + pad) sc.scrollTop = rowTop - pad
    else if (rowTop + rowHeight > sc.scrollTop + sc.clientHeight) sc.scrollTop = rowTop + rowHeight - sc.clientHeight + gap
    pendingFocus.current = k
    measure()
    requestAnimationFrame(() => {
      const el = gridRef.current?.querySelector<HTMLElement>(`[data-card-index="${k}"] a`)
      if (el) {
        pendingFocus.current = null
        el.focus({ preventScroll: true })
      }
    })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('[data-card-index]')
    if (!card || (e.target as HTMLElement).tagName !== 'A') return
    const k = Number(card.dataset.cardIndex)
    let next: number | null = null
    if (e.key === 'ArrowRight') next = k + 1
    else if (e.key === 'ArrowLeft') next = k - 1
    else if (e.key === 'ArrowDown') next = k + cols
    else if (e.key === 'ArrowUp') next = k - cols
    else if (e.key === 'Home' && e.ctrlKey) next = 0
    else if (e.key === 'End' && e.ctrlKey) next = items.length - 1
    if (next == null) return
    e.preventDefault()
    focusIndex(Math.max(0, Math.min(items.length - 1, next)))
  }

  const rowEls: ReactNode[] = []
  for (let r = win.start; r < Math.min(win.end, rows); r++) {
    const slice = items.slice(r * cols, r * cols + cols)
    rowEls.push(
      <div
        key={r}
        role="presentation"
        className="absolute inset-x-0 grid"
        style={{ top: r * stride, height: rowHeight, gap, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {slice.map((it, c) => (
          <div key={getKey(it)} role="listitem" aria-posinset={r * cols + c + 1} aria-setsize={items.length}>
            {renderItem(it, r * cols + c)}
          </div>
        ))}
      </div>,
    )
  }

  return (
    <div ref={gridRef} role="list" aria-label={label} onKeyDown={onKeyDown} className="relative" style={{ height: total }}>
      {rowEls}
    </div>
  )
}
