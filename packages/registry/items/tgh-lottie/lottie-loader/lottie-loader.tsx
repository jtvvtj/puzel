import { useMemo } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createLoaderAnimation, type LoaderVariant } from './animation'

export type LottieLoaderProps = {
  /** Estilo del loader */
  variant?: LoaderVariant
  /** Color principal */
  color?: string
  /** Color de la pista (solo spinner) */
  trackColor?: string
  /** Tamaño en px */
  size?: number
  /** Velocidad (1 = normal) */
  speed?: number
  /** Texto bajo la animación (vacío = sin texto) */
  label?: string
  className?: string
}

/** Indicador de carga animado con Lottie (spinner o puntos). */
export function LottieLoader({
  variant = 'spinner',
  color = '#6366f1',
  trackColor = '#e5e7eb',
  size = 96,
  speed = 1,
  label = 'Cargando…',
  className,
}: LottieLoaderProps) {
  const data = useMemo(() => createLoaderAnimation({ color, trackColor, variant }), [color, trackColor, variant])
  return (
    <div role="status" aria-live="polite" className={cn('inline-flex flex-col items-center gap-2', className)}>
      <Lottie src={data} loop autoplay speed={speed} aria-hidden style={{ width: size, height: size }} />
      {label ? <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">{label}</span> : <span className="sr-only">Cargando</span>}
    </div>
  )
}
