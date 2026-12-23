/** Escribir «@» en el chat y elegir un archivo de la app, como en VS Code. */
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'
import { pedir } from '@/lib/taller'
import { IconoArchivo } from '../scm/IconoArchivo'

export const ID_LISTA = 'chat-archivos'
interface Archivo { nombre: string; ruta: string; carpeta: boolean }
export interface Arroba { desde: number; hasta: number; busca: string }
/** Lo que se está escribiendo después de un «@». Un correo no abre la lista; en chino no hay espacios, y ahí sí se abre. */
export function arrobaEn(texto: string, cursor: number): Arroba | null {
  const m = /(?:^|[^A-Za-z0-9._%+-])@([^\s@]*)$/.exec(texto.slice(0, cursor))
  return m ? { desde: cursor - m[1]!.length - 1, hasta: cursor, busca: m[1]! } : null
}
export const ponMencion = (texto: string, a: Arroba, ruta: string) => ({ texto: `${texto.slice(0, a.desde)}@${ruta} ${texto.slice(a.hasta).replace(/^ /, '')}`, cursor: a.desde + ruta.length + 2 })

/** El que más se parece primero: con «package», package.json antes que package-lock.json. */
export function ordena<T extends { nombre: string; ruta: string }>(xs: T[], busca: string): T[] {
  if (!busca) return xs
  const b = busca.toLowerCase()
  const nota = (a: T) => [Number(!(b.includes('/') ? a.ruta : a.nombre).toLowerCase().startsWith(b)), a.ruta.split('/').length, a.nombre.length]
  return [...xs].sort((a, c) => nota(a).map((n, i) => n - nota(c)[i]!).find((d) => d) ?? 0)
}
/** La lista. Las teclas las recibe el cuadro de texto, que nunca pierde el foco: por eso `alTeclear` se entrega hacia afuera. */
export function ListaArchivos({ app, busca, actual, alElegir, alCerrar, alMarcar, teclas }: {
  app: string
  busca: string
  actual?: string | null
  alElegir: (ruta: string) => void
  alCerrar: () => void
  /** cuál está marcada, para los lectores de pantalla */
  alMarcar: (id: string | undefined) => void
  teclas: React.RefObject<((e: React.KeyboardEvent) => boolean) | null>
}) {
  const t = useT()
  // con lo que se buscó: mientras llega lo nuevo, lo de antes se ve pero no se puede elegir
  const [r, setR] = useState<{ busca: string; hay: Archivo[] } | null>(null)
  const hay = r?.hay
  const alDia = r?.busca === busca
  const [i, setI] = useState(0)
  const lista = useRef<HTMLUListElement>(null)
  useEffect(() => {
    let vivo = true
    // sin nada escrito, los que tienen extensión: son casi todos, y salen primero los de más arriba
    const reloj = setTimeout(() => void pedir<{ encontrados: Archivo[] }>(`/apps/${app}/archivos?buscar=${encodeURIComponent(busca || '.')}`).then((x) => {
      if (!vivo) return
      const xs = ordena(x.encontrados.filter((a) => !a.carpeta), busca)
      const abierto = xs.find((a) => a.ruta === actual)
      setR({ busca, hay: [...(abierto ? [abierto] : []), ...xs.filter((a) => a !== abierto)].slice(0, 40) })
      setI(0)
    }, () => vivo && setR({ busca, hay: [] })), busca ? 120 : 0)
    return () => (clearTimeout(reloj), void (vivo = false))
  }, [app, busca, actual])
  useEffect(() => {
    // con llaves: en Chromium nuevo devuelve una promesa, y React la tomaría por la limpieza del efecto
    void lista.current?.children[i]?.scrollIntoView({ block: 'nearest' })
  }, [i, hay])
  const marcada = hay?.length ? `${ID_LISTA}-${i}` : undefined
  useEffect(() => alMarcar(marcada), [marcada, alMarcar])
  useEffect(() => {
    teclas.current = (e) => {
      if (e.key === 'Escape') return alCerrar(), true
      const elige = (e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab'
      // todavía buscando: ni elige el de antes ni manda el mensaje a medias
      if (elige && !alDia) return true
      if (!hay?.length) return false
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') return setI((x) => (x + (e.key === 'ArrowDown' ? 1 : hay.length - 1)) % hay.length), true
      if (elige) return alElegir(hay[i]!.ruta), true
      return false
    }
    return () => void (teclas.current = null)
  })
  return (
    <div className="absolute inset-x-0 bottom-full z-20 mb-1 overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-lg">
      {hay && !hay.length ? (
        <p role="status" className="px-3 py-2 text-muted-foreground">{t('pantalla-chat.chat.sin_archivos')}</p>
      ) : (
        <ul ref={lista} id={ID_LISTA} role="listbox" aria-label={t('pantalla-chat.chat.archivos_app')} className="max-h-56 overflow-y-auto p-1">
          {hay?.map((a, k) => (
            <li key={a.ruta} id={`${ID_LISTA}-${k}`} role="option" aria-selected={k === i} title={a.ruta} onMouseMove={() => setI(k)} onMouseDown={(e) => (e.preventDefault(), alElegir(a.ruta))} className={cn('flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1', k === i && 'bg-accent')}>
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
