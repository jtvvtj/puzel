/**
 * Imágenes subidas, pegadas o soltadas: se achican en el navegador (máx. 1600 px, WebP) para que el proyecto no pese
 * megas por foto. Quedan como data URL dentro del proyecto (IndexedDB) y del código exportado.
 */
import { t } from '@/lib/idioma'

const MAX_SIDE = 1600
const MAX_INPUT = 25 * 1024 * 1024

export async function fileToImage(file: File): Promise<{ src: string; w: number; h: number }> {
  if (!/^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/.test(file.type)) throw new Error(t('pantalla-barrido.imagen.no_es'))
  if (file.size > MAX_INPUT) throw new Error(t('pantalla-barrido.imagen.pesa'))
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * k))
    const h = Math.max(1, Math.round(img.naturalHeight * k))
    // SVG y GIF animados se dejan como vienen (el canvas los aplanaría)
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      const src = await new Promise<string>((ok, ko) => {
        const r = new FileReader()
        r.onload = () => ok(String(r.result))
        r.onerror = () => ko(r.error)
        r.readAsDataURL(file)
      })
      return { src, w, h }
    }
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0, w, h)
    return { src: c.toDataURL('image/webp', 0.85), w, h }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Tamaño inicial dentro de la mesa: proporcional y sin pasar de `maxW`. */
export function fitSize(w: number, h: number, maxW: number) {
  const k = Math.min(1, maxW / w)
  return { w: Math.round(w * k), h: Math.round(h * k) }
}
