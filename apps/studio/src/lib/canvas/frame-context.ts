/**
 * Documento del iframe del canvas (lo provee el override `iframe` de Puck).
 * Los nodos lo usan para inyectar CSS aislado (items html-css) y Tailwind JIT (Custom JSX)
 * dentro del iframe, no en el Studio.
 */
import { createContext, useContext, useEffect } from 'react'

export const FrameDocContext = createContext<Document | null>(null)
export const useFrameDoc = () => useContext(FrameDocContext)

/** Conteo de referencias por documento: el <style> vive mientras algún nodo lo use. */
const refs = new WeakMap<Document, Map<string, { el: HTMLStyleElement; count: number }>>()

export function acquireStyle(doc: Document, key: string, css: string | (() => Promise<string>)): () => void {
  let map = refs.get(doc)
  if (!map) refs.set(doc, (map = new Map()))
  const cur = map.get(key)
  if (cur) {
    cur.count++
  } else {
    const el = doc.createElement('style')
    el.dataset.puzel = key
    doc.head.appendChild(el)
    map.set(key, { el, count: 1 })
    if (typeof css === 'string') el.textContent = css
    else css().then((t) => (el.textContent = t)).catch(() => {})
  }
  return () => {
    const e = map!.get(key)
    if (!e) return
    if (--e.count <= 0) {
      e.el.remove()
      map!.delete(key)
    }
  }
}

/** Mantiene un <style> en el documento del iframe mientras el componente esté montado. */
export function useFrameStyle(key: string | null, css: string | (() => Promise<string>) | null) {
  const doc = useFrameDoc()
  useEffect(() => {
    if (!doc || !key || css == null) return
    return acquireStyle(doc, key, css)
    // css (función) cambia de identidad en cada render; la clave identifica el contenido
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, key])
}
