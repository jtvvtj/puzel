/**
 * Un primer mensaje que deja otra página (p. ej. «Aprende construyendo») para el chat de una app: queda escrito en la
 * caja del chat, y la persona lo lee y lo envía si quiere. Nunca se envía solo.
 */
const clave = (app: string) => `puzel-chat-borrador-${app}`

export function dejarBorrador(app: string, texto: string) {
  try {
    localStorage.setItem(clave(app), texto.slice(0, 4000))
    // el chat a la derecha de «Archivos», abierto, para que se vea el mensaje
    const k = 'puzel-ia-panel:archivos'
    const x = JSON.parse(localStorage.getItem(k) ?? 'null') as { ancho?: number } | null
    localStorage.setItem(k, JSON.stringify({ abierto: true, ancho: typeof x?.ancho === 'number' ? x.ancho : 400 }))
  } catch {}
  // si el chat de esa app ya está a la vista, lo toma al tiro
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENTO, { detail: app }))
}
export const EVENTO = 'puzel-borrador-chat'

/** Lo toma una sola vez: después de escribirlo en la caja, se borra. */
export function tomarBorrador(app: string): string {
  try {
    const t = localStorage.getItem(clave(app))
    if (t) localStorage.removeItem(clave(app))
    return t ?? ''
  } catch {
    return ''
  }
}
