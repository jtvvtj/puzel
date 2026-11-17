import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaDotsProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color de puntos */
  color?: string
  /** Color de líneas */
  color2?: string
  /** Tamaño de punto */
  size?: number
  /** Espaciado */
  spacing?: number
  /** Mostrar líneas */
  showLines?: boolean
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Campo de puntos — Vanta.js (dots) montado con three.js. */
export function VantaDots({
  backgroundColor = '#222222',
  color = '#ff8820',
  color2 = '#ff8820',
  size = 3,
  spacing = 35,
  showLines = true,
  mouseControls = true,
  children,
  className,
}: VantaDotsProps) {
  const ref = useVanta('dots', {
    backgroundColor: toVantaColor(backgroundColor),
    color: toVantaColor(color),
    color2: toVantaColor(color2),
    size,
    spacing,
    showLines,
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
