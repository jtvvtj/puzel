import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaBirdsProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color 1 */
  color1?: string
  /** Color 2 */
  color2?: string
  /** Modo de color */
  colorMode?: 'varianceGradient' | 'lerpGradient' | 'variance' | 'lerp'
  /** Tamaño de pájaro */
  birdSize?: number
  /** Envergadura */
  wingSpan?: number
  /** Velocidad máxima */
  speedLimit?: number
  /** Separación */
  separation?: number
  /** Alineación */
  alignment?: number
  /** Cohesión */
  cohesion?: number
  /** Cantidad */
  quantity?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Bandada de pájaros — Vanta.js (birds) montado con three.js. */
export function VantaBirds({
  backgroundColor = '#07192f',
  color1 = '#ff0000',
  color2 = '#00d1ff',
  colorMode = 'varianceGradient',
  birdSize = 1,
  wingSpan = 30,
  speedLimit = 5,
  separation = 20,
  alignment = 20,
  cohesion = 20,
  quantity = 5,
  mouseControls = true,
  children,
  className,
}: VantaBirdsProps) {
  const ref = useVanta('birds', {
    backgroundColor: toVantaColor(backgroundColor),
    color1: toVantaColor(color1),
    color2: toVantaColor(color2),
    colorMode,
    birdSize,
    wingSpan,
    speedLimit,
    separation,
    alignment,
    cohesion,
    quantity,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
