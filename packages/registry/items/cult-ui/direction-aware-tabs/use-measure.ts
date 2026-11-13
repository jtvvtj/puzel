// Reemplazo mínimo de react-use-measure (ResizeObserver) para no añadir dependencias
import { useCallback, useEffect, useState } from 'react'

export type RectReadOnly = { x: number; y: number; width: number; height: number; top: number; right: number; bottom: number; left: number }
const EMPTY: RectReadOnly = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 }

export default function useMeasure(_opts?: unknown): [(el: Element | null) => void, RectReadOnly, () => void] {
  const [el, setEl] = useState<Element | null>(null)
  const [bounds, setBounds] = useState<RectReadOnly>(EMPTY)
  const ref = useCallback((node: Element | null) => setEl(node), [])
  const measure = useCallback(() => {
    if (!el) return
    const r = el.getBoundingClientRect()
    setBounds({ x: r.x, y: r.y, width: r.width, height: r.height, top: r.top, right: r.right, bottom: r.bottom, left: r.left })
  }, [el])
  useEffect(() => {
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [el, measure])
  return [ref, bounds, measure]
}
