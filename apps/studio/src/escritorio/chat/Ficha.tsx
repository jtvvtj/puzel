/** Un archivo adjunto en el chat: el ícono de su tipo y su nombre. La carpeta va al pasar el mouse, o a la vista si hay dos iguales. */
import type { ReactNode } from 'react'
import * as L from '@/components/icons'
import { IconoArchivo } from '../scm/IconoArchivo'

/** «src/page.tsx:3-9» → la ruta y los renglones, como quedan guardados en la conversación. */
export function partes(nombre: string): { ruta: string; desde?: number; hasta?: number } {
  const m = /^(.+):(\d+)-(\d+)$/.exec(nombre)
  return m ? { ruta: m[1]!, desde: +m[2]!, hasta: +m[3]! } : { ruta: nombre }
}
/** Solo el nombre, salvo que otro adjunto se llame igual en otra carpeta. */
export function nombreCorto(ruta: string, todas: string[]): string {
  const corto = ruta.split('/').pop() || ruta
  return todas.some((r) => r !== ruta && r.split('/').pop() === corto) ? ruta : corto
}

export function Ficha({ ruta, todas, extra, imagen, children }: { ruta: string; todas: string[]; extra?: string; imagen?: boolean; children?: ReactNode }) {
  return (
    <span title={ruta} className="inline-flex h-6 max-w-full items-center gap-1.5 rounded-md bg-[var(--boton-gris)] px-1.5 text-xs">
      {imagen ? <L.Image className="size-3.5 shrink-0" aria-hidden /> : <IconoArchivo nombre={ruta} />}
      <span className="truncate">{nombreCorto(ruta, todas)}{extra && ` (${extra})`}</span>
      {children}
    </span>
  )
}
