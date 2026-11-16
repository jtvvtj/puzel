import { useMemo, useState } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createErrorAnimation } from './animation'

export type LottieErrorProps = {
  /** Color del error */
  color?: string
  /** Tamaño de la animación en px */
  size?: number
  /** Título */
  title?: string
  /** Mensaje */
  message?: string
  /** Texto del botón de reintento (vacío = sin botón) */
  retryLabel?: string
  /** Texto del enlace secundario (vacío = sin enlace) */
  secondaryLabel?: string
  /** Velocidad (1 = normal) */
  speed?: number
  onRetry?: () => void
  className?: string
}

/** Estado de error con X animada que tiembla. "Reintentar" vuelve a reproducirla. */
export function LottieError({
  color = '#dc2626',
  size = 140,
  title = 'No pudimos procesar tu pago',
  message = 'Tu banco rechazó la operación. Revisa los datos de la tarjeta e inténtalo de nuevo.',
  retryLabel = 'Reintentar',
  secondaryLabel = 'Usar otro método',
  speed = 1,
  onRetry,
  className,
}: LottieErrorProps) {
  const data = useMemo(() => createErrorAnimation({ color }), [color])
  const [run, setRun] = useState(0)
  return (
    <div role="alert" className={cn('flex max-w-sm flex-col items-center text-center', className)}>
      <Lottie key={run} src={data} loop={false} autoplay speed={speed} aria-hidden style={{ width: size, height: size }} />
      {title && <h3 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">{title}</h3>}
      {message && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{message}</p>}
      <div className="mt-5 flex items-center gap-3">
        {retryLabel && (
          <button
            type="button"
            onClick={() => {
              setRun((r) => r + 1)
              onRetry?.()
            }}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
            style={{ backgroundColor: color }}
          >
            {retryLabel}
          </button>
        )}
        {secondaryLabel && (
          <button type="button" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800">
            {secondaryLabel}
          </button>
        )}
      </div>
    </div>
  )
}
