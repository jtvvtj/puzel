import type { ReactNode } from 'react'
import { cn } from '@reg/lib/utils'
import { toVantaColor, useVanta } from '@reg/vanta/use-vanta/use-vanta'

export type VantaRingsProps = {
  /** Color de fondo */
  backgroundColor?: string
  /** Color */
  color?: string
  /** El fondo reacciona al mouse */
  mouseControls?: boolean
  /** Contenido encima del fondo */
  children?: ReactNode
  className?: string
}

/** Anillos — Vanta.js (rings) montado con three.js. */
export function VantaRings({
  backgroundColor = '#202428',
  color = '#88ff00',
  mouseControls = true,
  children,
  className,
}: VantaRingsProps) {
  const ref = useVanta('rings', {
    backgroundColor: toVantaColor(backgroundColor),
    color: toVantaColor(color),
    mouseControls,
  })

  return (
    <div className={cn('relative isolate h-full min-h-80 w-full overflow-hidden', className)}>
      <div ref={ref} aria-hidden className="absolute inset-0 -z-10" />
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  )
}
