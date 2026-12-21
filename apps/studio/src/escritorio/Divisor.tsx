/** La barra fina entre dos paneles: se arrastra con el mouse, con las flechas del teclado, y doble clic la deja como estaba. */
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/idioma'

/** Un ancho recordado por pantalla (`clave`), siempre entre `min` y `max`. */
export function useAncho(clave: string, inicial: number, min: number, max: number) {
  const k = `puzel-ancho:${clave}`
  const [ancho, setAncho] = useState(() => {
    const n = Number(localStorage.getItem(k))
    return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : inicial
  })
  useEffect(() => localStorage.setItem(k, String(ancho)), [k, ancho])
  return { ancho, ponerAncho: (n: number) => setAncho(Math.round(Math.min(max, Math.max(min, n)))), min, max, inicial }
}

/**
 * `lado`: dónde queda el panel que cambia de ancho respecto de la barra. «izquierda»: arrastrar a la derecha lo agranda
 * (las carpetas); «derecha»: arrastrar a la izquierda lo agranda (la app y el chat).
 */
export function Divisor({ ancho, ponerAncho, min, max, inicial, etiqueta, lado, className }: { ancho: number; ponerAncho: (n: number) => void; min: number; max: number; inicial: number; etiqueta: string; lado: 'izquierda' | 'derecha'; className?: string }) {
  const t = useT()
  const [moviendo, setMoviendo] = useState(false)
  const poner = useRef(ponerAncho)
  poner.current = ponerAncho
  // los oyentes del arrastre no cambian entre dibujos: si no, se soltaría solo al primer movimiento
  const fin = useRef<() => void>(() => {})
  // el doble clic se cuenta a mano: al empezar a arrastrar se evita lo que el navegador haría con el mouse
  const ultimo = useRef(0)
  useEffect(() => () => fin.current(), [])
  const signo = lado === 'izquierda' ? 1 : -1
  const empezar = (x: number) => {
    const desde = ancho
    const mover = (ev: PointerEvent) => poner.current(desde + signo * (ev.clientX - x))
    const soltar = () => {
      setMoviendo(false)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
    }
    fin.current = soltar
    setMoviendo(true)
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
  }
  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={etiqueta}
        aria-valuenow={ancho}
        aria-valuemin={min}
        aria-valuemax={max}
        title={`${etiqueta}. ${t('pantalla-archivos.divisor.doble_clic')}`}
        tabIndex={0}
        onKeyDown={(e) => {
          const paso = e.shiftKey ? 96 : 24
          if (e.key === 'ArrowRight') (e.preventDefault(), ponerAncho(ancho + signo * paso))
          else if (e.key === 'ArrowLeft') (e.preventDefault(), ponerAncho(ancho - signo * paso))
          else if (e.key === 'Home') (e.preventDefault(), ponerAncho(min))
          else if (e.key === 'End') (e.preventDefault(), ponerAncho(max))
          else if (e.key === 'Enter') (e.preventDefault(), ponerAncho(inicial))
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          e.currentTarget.focus()
          const ahora = e.timeStamp
          if (ahora - ultimo.current < 450) return (ultimo.current = 0, ponerAncho(inicial))
          ultimo.current = ahora
          empezar(e.clientX)
        }}
        className={cn('absolute inset-y-0 z-10 w-2 cursor-col-resize outline-none hover:bg-ring/40 focus-visible:bg-ring/60', lado === 'izquierda' ? '-right-1' : '-left-1', moviendo && 'bg-ring/60', className)}
      />
      {/* mientras se arrastra, el editor y la app no se quedan con el mouse */}
      {moviendo && <div className="fixed inset-0 z-50 cursor-col-resize" />}
    </>
  )
}
