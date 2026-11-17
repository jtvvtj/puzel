import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaNetProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color */
  color?: string
  /** Puntos */
  points?: number
  /** Distancia máxima */
  maxDistance?: number
  /** Espaciado */
  spacing?: number
  /** Mostrar puntos */
  showDots?: boolean
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Red de nodos — Vanta.js (net) montado con three.js. */
export function VantaNet({
  backgroundColor = '#23153c',
  color = '#ff3f81',
  points = 10,
  maxDistance = 20,
  spacing = 15,
  showDots = true,
  mouseControls = true,
  children,
  className,
}: VantaNetProps) {
  const ref = useVanta('net', {
    backgroundColor: toVantaColor(backgroundColor),
    color: toVantaColor(color),
    points,
    maxDistance,
    spacing,
    showDots,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
