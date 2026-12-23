/** La vista previa de un .md: lo que se está escribiendo, ya con formato. Las imágenes son las de la carpeta de la app. */
import { useEffect, useState } from 'react'
import { Marked } from 'marked'
import { t as tr } from '@/lib/idioma'
import { pedir } from '@/lib/taller'
import { Hoja } from './Hoja'
import { limpiar } from './limpio'

const md = new Marked({ gfm: true })
const IMAGENES = 100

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
  const [hecho, setHecho] = useState<DocumentFragment | 'mal' | null>(null)
  useEffect(() => {
    let vivo = true
    const pedidas = new Map<string, Promise<string | undefined>>()
    const traer = (r: string) => {
      const ya = pedidas.get(r)
      if (ya || pedidas.size >= IMAGENES || !/\.(png|jpe?g|gif|webp|avif|ico)$/i.test(r)) return ya
      const x = pedir<{ imagen?: string }>(`/apps/${app}/archivo?ruta=${encodeURIComponent(r)}`).then((y) => y.imagen, () => undefined)
      pedidas.set(r, x)
      return x
    }
    const faltan: Promise<void>[] = []
    let f: DocumentFragment
    try {
      // lo de arriba entre «---» son datos para programas, no parte del texto
      const html = md.parse(texto.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, ''), { async: false })
      f = limpiar(html, (img, src) => {
        const dentro = desde(ruta, src)
        const nombre = img.alt || src.split('/').pop() || src
        const enTexto = (x: string) => img.replaceWith(Object.assign(document.createElement('em'), { textContent: x }))
        if (!dentro) return enTexto(tr('pantalla-documentos.imagen_afuera', { nombre }))
        const x = traer(dentro)
        if (x) faltan.push(x.then((y) => void (y ? (img.src = y) : enTexto(nombre))))
        else enTexto(nombre)
      })
    } catch {
      // miles de citas o listas una dentro de otra: el lector no puede con ellas
      setHecho('mal')
      return
    }
    if (!faltan.length) setHecho(f)
    else void Promise.all(faltan).then(() => vivo && setHecho(f))
    return () => void (vivo = false)
  }, [app, ruta, texto])
  if (hecho === 'mal') return <div role="status" className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{tr('pantalla-documentos.no_se_puede')}</div>
  return hecho && <Hoja contenido={hecho} nombre={ruta.split('/').pop()!} />
}
