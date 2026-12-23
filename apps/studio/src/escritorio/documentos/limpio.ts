/**
 * El HTML de un documento, antes de mostrarlo: solo etiquetas de texto, tablas e imágenes. Sin programas, estilos,
 * formularios ni nada que se pida a internet.
 */
import DOMPurify from 'dompurify'

const ETIQUETAS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'sup', 'sub', 'code', 'pre', 'kbd', 'mark', 'blockquote', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'img', 'a', 'details', 'summary', 'div', 'span', 'input']
const DE_IMAGEN = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,/i

/** `imagen`: qué hacer con la que no viene dentro del documento (una de la carpeta, o una de internet). */
export function limpiar(html: string, imagen?: (img: HTMLImageElement, src: string) => void): DocumentFragment {
  const f = DOMPurify.sanitize(html, { ALLOWED_TAGS: ETIQUETAS, ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'colspan', 'rowspan', 'align', 'start', 'open', 'type', 'checked'], ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, RETURN_DOM_FRAGMENT: true }) ?? new DocumentFragment()
  for (const a of f.querySelectorAll('a')) {
    // afuera, en el navegador; un enlace a otra parte queda como texto
    if (/^https?:\/\//i.test(a.getAttribute('href') ?? '')) Object.assign(a, { target: '_blank', rel: 'noreferrer noopener' })
    else a.removeAttribute('href')
  }
  // las casillas de una lista de tareas se miran, no se marcan
  for (const i of f.querySelectorAll('input')) i.type === 'checkbox' ? (i.disabled = true) : i.remove()
  for (const i of f.querySelectorAll('img')) {
    const src = i.getAttribute('src') ?? ''
    if (DE_IMAGEN.test(src)) continue
    i.removeAttribute('src')
    if (imagen) imagen(i, src)
    else i.remove()
  }
  return f
}
