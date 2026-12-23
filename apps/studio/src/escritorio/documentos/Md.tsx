/** La vista previa de un .md: lo que se está escribiendo, ya con formato. Las imágenes son las de la carpeta de la app. */
import { useEffect, useState } from 'react'
import { Marked } from 'marked'
import { t as tr } from '@/lib/idioma'
import { pedir } from '@/lib/taller'
import { Hoja } from './Hoja'
import { limpiar } from './limpio'

const md = new Marked({ gfm: true })

/** «../fotos/a.png» visto desde «docs/guia.md»: la ruta dentro de la app, o nada si se sale. */
export function desde(ruta: string, src: string): string | null {
  let limpia: string
  try {
    limpia = decodeURIComponent(src.replace(/[?#].*$/, ''))
  } catch {
    return null
  }
  if (!limpia || /^([a-z][a-z\d+.-]*:|\/\/)/i.test(limpia)) return null
  const p = limpia.startsWith('/') ? [] : ruta.split('/').slice(0, -1)
  for (const x of limpia.split('/')) {
    if (!x || x === '.') continue
    if (x !== '..') p.push(x)
    else if (p.pop() === undefined) return null
  }
  return p.join('/')
}

export default function Md({ app, ruta, texto }: { app: string; ruta: string; texto: string }) {
  const [hecho, setHecho] = useState<DocumentFragment | null>(null)
  useEffect(() => {
    let vivo = true
    // lo de arriba entre «---» son datos para programas, no parte del texto
    const html = md.parse(texto.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, ''), { async: false })
    const faltan: Promise<void>[] = []
    const f = limpiar(html, (img, src) => {
      const dentro = desde(ruta, src)
      const nombre = img.alt || src.split('/').pop() || src
      const enTexto = (x: string) => img.replaceWith(Object.assign(document.createElement('em'), { textContent: x }))
      if (!dentro) return enTexto(tr('pantalla-documentos.imagen_afuera', { nombre }))
      faltan.push(
        pedir<{ imagen?: string }>(`/apps/${app}/archivo?ruta=${encodeURIComponent(dentro)}`).then(
          (x) => void (x.imagen ? (img.src = x.imagen) : enTexto(nombre)),
          () => enTexto(nombre),
        ),
      )
    })
    if (!faltan.length) setHecho(f)
    else void Promise.all(faltan).then(() => vivo && setHecho(f))
    return () => void (vivo = false)
  }, [app, ruta, texto])
  return hecho && <Hoja contenido={hecho} nombre={ruta.split('/').pop()!} />
}
