import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaHaloProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color base */
  baseColor?: string
  /** Amplitud */
  amplitudeFactor?: number
  /** Tamaño */
  size?: number
  /** Desplazamiento X */
  xOffset?: number
  /** Desplazamiento Y */
  yOffset?: number
  /** Velocidad */
  speed?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Halo — Vanta.js (halo) montado con three.js. */
export function VantaHalo({
  backgroundColor = '#131a43',
  baseColor = '#001a59',
  amplitudeFactor = 1,
  size = 1,
  xOffset = 0,
  yOffset = 0,
  speed = 1,
  mouseControls = true,
  children,
  className,
}: VantaHaloProps) {
  const ref = useVanta('halo', {
    backgroundColor: toVantaColor(backgroundColor),
    baseColor: toVantaColor(baseColor),
    amplitudeFactor,
    size,
    xOffset,
    yOffset,
    speed,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
