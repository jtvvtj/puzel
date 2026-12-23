/** Escribir «@» en el chat y elegir un archivo de la app, como en VS Code. */
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { pedir } from '@/lib/taller'
import { IconoArchivo } from '../scm/IconoArchivo'

interface Archivo { nombre: string; ruta: string; carpeta: boolean }
export interface Arroba { desde: number; hasta: number; busca: string }
/** Lo que se está escribiendo después de un «@» (al comienzo o tras un espacio: un correo no abre la lista). */
export function arrobaEn(texto: string, cursor: number): Arroba | null {
  const m = /(?:^|\s)@([^\s@]*)$/.exec(texto.slice(0, cursor))
  return m ? { desde: cursor - m[1]!.length - 1, hasta: cursor, busca: m[1]! } : null
}
export const ponMencion = (texto: string, a: Arroba, ruta: string) => ({ texto: `${texto.slice(0, a.desde)}@${ruta} ${texto.slice(a.hasta).replace(/^ /, '')}`, cursor: a.desde + ruta.length + 2 })

/** La lista. Las teclas las recibe el cuadro de texto, que nunca pierde el foco: por eso `alTeclear` se entrega hacia afuera. */
export function ListaArchivos({ app, busca, actual, alElegir, alCerrar, teclas }: {
  app: string
  busca: string
  actual?: string | null
  alElegir: (ruta: string) => void
  alCerrar: () => void
  teclas: React.RefObject<((e: React.KeyboardEvent) => boolean) | null>
}) {
  const t = useT()
  const [hay, setHay] = useState<Archivo[] | null>(null)
  const [i, setI] = useState(0)
  const lista = useRef<HTMLUListElement>(null)
  useEffect(() => {
    let vivo = true
    // sin nada escrito, los que tienen extensión: son casi todos, y salen primero los de más arriba
    const r = setTimeout(() => void pedir<{ encontrados: Archivo[] }>(`/apps/${app}/archivos?buscar=${encodeURIComponent(busca || '.')}`).then((x) => {
      if (!vivo) return
      const xs = x.encontrados.filter((a) => !a.carpeta)
      const abierto = xs.find((a) => a.ruta === actual)
      setHay([...(abierto ? [abierto] : []), ...xs.filter((a) => a !== abierto)].slice(0, 40))
      setI(0)
    }, () => vivo && setHay([])), busca ? 120 : 0)
    return () => (clearTimeout(r), void (vivo = false))
  }, [app, busca, actual])
  useEffect(() => {
    // con llaves: en Chromium nuevo devuelve una promesa, y React la tomaría por la limpieza del efecto
    void lista.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }, [i, hay])
  useEffect(() => {
    teclas.current = (e) => {
      if (e.key === 'Escape') return alCerrar(), true
      if (!hay?.length) return false
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') return setI((x) => (x + (e.key === 'ArrowDown' ? 1 : hay.length - 1)) % hay.length), true
      if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') return alElegir(hay[i]!.ruta), true
      return false
    }
    return () => void (teclas.current = null)
  })
  return (
    <div className="absolute inset-x-0 bottom-full z-20 mb-1 overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-lg">
      {hay && !hay.length ? (
        <p className="px-3 py-2 text-muted-foreground">{t('pantalla-chat.chat.sin_archivos')}</p>
      ) : (
        <ul ref={lista} role="listbox" aria-label={t('pantalla-chat.chat.archivos_app')} className="max-h-56 overflow-y-auto p-1">
          {hay?.map((a, k) => (
            <li key={a.ruta} role="option" aria-selected={k === i} title={a.ruta} onMouseMove={() => setI(k)} onMouseDown={(e) => (e.preventDefault(), alElegir(a.ruta))} className={cn('flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1', k === i && 'bg-accent')}>
              <IconoArchivo nombre={a.nombre} />
              <span className="shrink-0 truncate">{a.nombre}</span>
              <span className="min-w-0 flex-1 truncate text-right text-xs text-muted-foreground">{a.ruta.split('/').slice(0, -1).join('/')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
