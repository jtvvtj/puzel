import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaCloudsProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Cielo */
  skyColor?: string
  /** Nubes */
  cloudColor?: string
  /** Sombra de nubes */
  cloudShadowColor?: string
  /** Sol */
  sunColor?: string
  /** Destello del sol */
  sunGlareColor?: string
  /** Luz solar */
  sunlightColor?: string
  /** Velocidad */
  speed?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Nubes — Vanta.js (clouds) montado con three.js. */
export function VantaClouds({
  backgroundColor = '#ffffff',
  skyColor = '#68b8d7',
  cloudColor = '#adc1de',
  cloudShadowColor = '#183550',
  sunColor = '#ff9919',
  sunGlareColor = '#ff6633',
  sunlightColor = '#ff9933',
  speed = 1,
  mouseControls = true,
  children,
  className,
}: VantaCloudsProps) {
  const ref = useVanta('clouds', {
    backgroundColor: toVantaColor(backgroundColor),
    skyColor: toVantaColor(skyColor),
    cloudColor: toVantaColor(cloudColor),
    cloudShadowColor: toVantaColor(cloudShadowColor),
    sunColor: toVantaColor(sunColor),
    sunGlareColor: toVantaColor(sunGlareColor),
    sunlightColor: toVantaColor(sunlightColor),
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
