import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaWavesProps = {
  /** Color */
  color?: string
  /** Brillo */
  shininess?: number
  /** Altura de ola */
  waveHeight?: number
  /** Velocidad de ola */
  waveSpeed?: number
  /** Zoom */
  zoom?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Olas — Vanta.js (waves) montado con three.js. */
export function VantaWaves({
  color = '#005588',
  shininess = 30,
  waveHeight = 15,
  waveSpeed = 1,
  zoom = 1,
  mouseControls = true,
  children,
  className,
}: VantaWavesProps) {
  const ref = useVanta('waves', {
    color: toVantaColor(color),
    shininess,
    waveHeight,
    waveSpeed,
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
