import { useMemo, useState } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createSuccessAnimation } from './animation'

export type LottieSuccessProps = {
  /** Color del check */
  color?: string
  /** Tamaño de la animación en px */
  size?: number
  /** Título (vacío = solo animación) */
  title?: string
  /** Mensaje */
  message?: string
  /** Texto del botón (vacío = sin botón) */
  actionLabel?: string
  /** Repetir en bucle */
  loop?: boolean
  /** Velocidad (1 = normal) */
  speed?: number
  onAction?: () => void
  className?: string
}

/** Confirmación de éxito con check animado. Al pulsar el botón se vuelve a reproducir. */
export function LottieSuccess({
  color = '#16a34a',
  size = 140,
  title = '¡Pago completado!',
  message = 'Te enviamos el comprobante a tu correo.',
  actionLabel = 'Continuar',
  loop = false,
  speed = 1,
  onAction,
  className,
}: LottieSuccessProps) {
  const data = useMemo(() => createSuccessAnimation({ color }), [color])
  const [run, setRun] = useState(0)
  return (
    <div className={cn('flex max-w-sm flex-col items-center text-center', className)}>
      <Lottie key={run} src={data} loop={loop} autoplay speed={speed} role="img" aria-label="Éxito" style={{ width: size, height: size }} />
      {title && <h3 className="mt-2 text-xl font-semibold text-neutral-900 dark:text-white">{title}</h3>}
      {message && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{message}</p>}
      {actionLabel && (
        <button
          type="button"
          onClick={() => {
            setRun((r) => r + 1)
            onAction?.()
          }}
          className="mt-5 rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
          style={{ backgroundColor: color }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
