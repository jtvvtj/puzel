import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaClouds2Props = {
  /** Color de fondo */
  backgroundColor?: string
  /** Cielo */
  skyColor?: string
  /** Nubes */
  cloudColor?: string
  /** Luz */
  lightColor?: string
  /** Velocidad */
  speed?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Nubes nocturnas — Vanta.js (clouds2) montado con three.js. */
export function VantaClouds2({
  backgroundColor = '#000000',
  skyColor = '#5ca6ca',
  cloudColor = '#334d80',
  lightColor = '#ffffff',
  speed = 1,
  mouseControls = true,
  children,
  className,
}: VantaClouds2Props) {
  const ref = useVanta('clouds2', {
    backgroundColor: toVantaColor(backgroundColor),
    skyColor: toVantaColor(skyColor),
    cloudColor: toVantaColor(cloudColor),
    lightColor: toVantaColor(lightColor),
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
