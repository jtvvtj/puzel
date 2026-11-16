import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaCellsProps = {
  /** Color 1 */
  color1?: string
  /** Color 2 */
  color2?: string
  /** Tamaño */
  size?: number
  /** Velocidad */
  speed?: number
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Células — Vanta.js (cells) montado con three.js. */
export function VantaCells({
  color1 = '#008c8c',
  color2 = '#f2e735',
  size = 1.5,
  speed = 1,
  mouseControls = true,
  children,
  className,
}: VantaCellsProps) {
  const ref = useVanta('cells', {
    color1: toVantaColor(color1),
    color2: toVantaColor(color2),
    size,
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
