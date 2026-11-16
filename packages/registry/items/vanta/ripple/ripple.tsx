import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaRippleProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color 1 */
  color1?: string
  /** Color 2 */
  color2?: string
  /** Amplitud */
  amplitudeFactor?: number
  /** Anillos */
  ringFactor?: number
  /** Rotación */
  rotationFactor?: number
  /** Velocidad */
  speed?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Ondas — Vanta.js (ripple) montado con three.js. */
export function VantaRipple({
  backgroundColor = '#f6f6f6',
  color1 = '#060b25',
  color2 = '#ffffff',
  amplitudeFactor = 1,
  ringFactor = 4,
  rotationFactor = 0.1,
  speed = 1,
  mouseControls = true,
  children,
  className,
}: VantaRippleProps) {
  const ref = useVanta('ripple', {
    backgroundColor: toVantaColor(backgroundColor),
    color1: toVantaColor(color1),
    color2: toVantaColor(color2),
    amplitudeFactor,
    ringFactor,
    rotationFactor,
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
