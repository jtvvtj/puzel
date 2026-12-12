/**
 * Documento del canvas libre con deshacer/rehacer. `set` cambia sin historial (mientras se arrastra);
 * `commit` guarda un punto en el historial (al soltar, al editar una prop…). Sin efectos dentro de los updaters de
 * React: el estado vigente vive también en una ref (StrictMode llama dos veces a los updaters).
 */
import { useCallback, useRef, useState } from 'react'
import type { FreeDoc } from './model'

const MAX = 120
type Next = FreeDoc | ((d: FreeDoc) => FreeDoc)

export function useFreeHistory(initial: FreeDoc, onChange: (d: FreeDoc) => void) {
  const [doc, setDoc] = useState(initial)
  const cur = useRef(initial)
  /** último estado guardado en el historial */
  const base = useRef(initial)
  const past = useRef<FreeDoc[]>([])
  const future = useRef<FreeDoc[]>([])
  const [, force] = useState(0)

  const apply = (next: Next) => (typeof next === 'function' ? next(cur.current) : next)

  const set = useCallback((next: Next) => {
    cur.current = apply(next)
    setDoc(cur.current)
  }, [])

  const commit = useCallback(
    (next?: Next) => {
      if (next !== undefined) cur.current = apply(next)
      const n = cur.current
      setDoc(n)
      if (n === base.current) return
      past.current = [...past.current.slice(-MAX + 1), base.current]
      future.current = []
      base.current = n
      onChange(n)
      force((x) => x + 1)
    },
    [onChange],
  )

  const jump = useCallback(
    (from: FreeDoc[], to: FreeDoc[]) => {
      const target = from.pop()
      if (!target) return
      to.push(base.current)
      base.current = cur.current = target
      setDoc(target)
      onChange(target)
      force((x) => x + 1)
    },
    [onChange],
  )
  const undo = useCallback(() => jump(past.current, future.current), [jump])
  const redo = useCallback(() => jump(future.current, past.current), [jump])

  return { doc, set, commit, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0, current: cur }
}
