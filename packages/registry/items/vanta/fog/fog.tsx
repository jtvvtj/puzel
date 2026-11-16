import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaFogProps = {
  /** Luces */
  highlightColor?: string
  /** Tonos medios */
  midtoneColor?: string
  /** Sombras */
  lowlightColor?: string
  /** Color base */
  baseColor?: string
  /** Desenfoque */
  blurFactor?: number
  /** Velocidad */
  speed?: number
  /** Zoom */
  zoom?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Niebla — Vanta.js (fog) montado con three.js. */
export function VantaFog({
  highlightColor = '#ffc300',
  midtoneColor = '#ff1f00',
  lowlightColor = '#2d00ff',
  baseColor = '#ffebeb',
  blurFactor = 0.6,
  speed = 1,
  zoom = 1,
  mouseControls = true,
  children,
  className,
}: VantaFogProps) {
  const ref = useVanta('fog', {
    highlightColor: toVantaColor(highlightColor),
    midtoneColor: toVantaColor(midtoneColor),
    lowlightColor: toVantaColor(lowlightColor),
    baseColor: toVantaColor(baseColor),
    blurFactor,
    speed,
    zoom,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
