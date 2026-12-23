/** Un Word (.docx), solo para mirar: su contenido con formato simple, no el diseño exacto. */
import { useEffect, useState } from 'react'
import { Espera } from '@/components/piezas-ui'
import { useT } from '@/lib/idioma'
import { Hoja } from './Hoja'
import { limpiar } from './limpio'
import { abrirZip, MuyGrande, pocasEtiquetas } from './zip'

/** Con contraseña, Office no guarda un zip sino otra caja, que empieza así. */
const cerrado = (b: Uint8Array) => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0

/** Una misma imagen puede estar puesta mil veces: se cuenta cada una. */
const TOPE = 60_000_000

async function abrir(datos: Uint8Array): Promise<DocumentFragment> {
  // mammoth descomprime sin límite: antes se cuenta cuánto sale
  const zip = await abrirZip(datos)
  // en todas las partes, se llamen como se llamen: el nombre lo elige quien hizo el archivo
  for (const r of zip.rutas) pocasEtiquetas((await zip.leer(r))!, 500_000)
  const mammoth = (await import('mammoth')).default
  // su propia copia y nada más: con esto no busca archivos ni imágenes de afuera
  let van = 0
  // de a una: mammoth las pide todas juntas, y así al pasar del tope ya no se lee ninguna más
  let fila: Promise<unknown> = Promise.resolve()
  const convertImage = mammoth.images.imgElement((i) => {
    const una = fila.then(async () => {
      if (van > TOPE) return { src: '' }
      const b = await i.read('base64')
      van += b.length
      return { src: `data:${i.contentType};base64,${b}` }
    })
    fila = una.catch(() => {})
    return una
  })
  const { value } = await mammoth.convertToHtml({ arrayBuffer: datos.slice().buffer }, { convertImage, styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => h2:fresh"] })
  if (van > TOPE || value.length > TOPE * 1.1) throw new MuyGrande()
  return limpiar(value)
}

export default function Word({ datos, nombre }: { datos: Uint8Array; nombre: string }) {
  const t = useT()
  const [x, setX] = useState<DocumentFragment | string | null>(null)
  useEffect(() => {
    let vivo = true
    setX(null)
    if (cerrado(datos)) return setX(t('pantalla-documentos.con_clave'))
    abrir(datos).then(
      (f) => vivo && setX(f.textContent?.trim() || f.querySelector('img') ? f : t('pantalla-documentos.vacio')),
      (e) => vivo && setX(t(e instanceof MuyGrande ? 'pantalla-documentos.muy_grande' : 'pantalla-documentos.danado')),
    )
    return () => void (vivo = false)
  }, [datos, t])
  if (!x) return <Espera>{t('pantalla-documentos.abriendo')}</Espera>
  if (typeof x === 'string') return <div role="status" className="flex min-h-0 flex-1 items-center justify-center p-8 text-center text-muted-foreground">{x}</div>
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="shrink-0 bg-fondo px-4 py-1.5 text-xs text-muted-foreground">{t('pantalla-documentos.word_aviso')}</p>
      <Hoja contenido={x} nombre={nombre} />
    </div>
  )
}
