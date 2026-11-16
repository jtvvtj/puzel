import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaGlobeProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color de líneas */
  color?: string
  /** Color de puntos */
  color2?: string
  /** Tamaño */
  size?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Globo de conexiones — Vanta.js (globe) montado con three.js. */
export function VantaGlobe({
  backgroundColor = '#23153c',
  color = '#ff3f81',
  color2 = '#ffffff',
  size = 1,
  mouseControls = true,
  children,
  className,
}: VantaGlobeProps) {
  const ref = useVanta('globe', {
    backgroundColor: toVantaColor(backgroundColor),
    color: toVantaColor(color),
    color2: toVantaColor(color2),
    size,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
