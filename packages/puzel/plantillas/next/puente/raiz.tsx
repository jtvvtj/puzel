/**
 * Para una app hecha con Vite: su archivo de partida dibujaba la app con createRoot(...).render(<App />). Aquí ese dibujo
 * se guarda y lo muestra la página de Puzel, así la app queda igual y Puzel puede agregar lo suyo alrededor.
 */
import { useSyncExternalStore, type ReactNode } from "react"

let actual: ReactNode = null
const avisar = new Set<() => void>()
const poner = (x: ReactNode) => {
  actual = x
  for (const f of avisar) f()
}
const raiz = { render: poner, unmount: () => poner(null) }
export const createRoot = (_donde?: unknown, _opciones?: unknown) => raiz
export const hydrateRoot = (_donde: unknown, x: ReactNode) => (poner(x), raiz)
/** React 17: ReactDOM.render(<App />, donde) */
export const render = (x: ReactNode, _donde?: unknown) => poner(x)
export { createPortal, flushSync } from "react-dom"
export default { createRoot, hydrateRoot, render }

/** Lo que la app original quiso dibujar (se actualiza si lo vuelve a dibujar después). */
export function useRaiz(): ReactNode {
  return useSyncExternalStore((f) => (avisar.add(f), () => void avisar.delete(f)), () => actual, () => actual)
}
