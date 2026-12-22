import { useMemo, type ReactNode } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createEmptyStateAnimation } from './animation'

export type LottieEmptyStateProps = {
  /** Color de la ilustración y el botón */
  color?: string
  /** Relleno de la caja */
  surface?: string
  /** Tamaño de la animación en px */
  size?: number
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón (vacío = sin botón) */
  actionLabel?: string
  /** Velocidad (1 = normal) */
  speed?: number
  onAction?: () => void
  /** Contenido extra bajo la descripción (reemplaza al botón) */
  children?: ReactNode
  className?: string
}

/** Estado vacío con caja animada en bucle. */
export function LottieEmptyState({
  color = '#6366f1',
  surface = '#eef2ff',
  size = 180,
  title = 'Todavía no hay nada por aquí',
  description = 'Cuando crees tu primer proyecto aparecerá en esta lista.',
  actionLabel = 'Crear proyecto',
  speed = 1,
  onAction,
  children,
  className,
}: LottieEmptyStateProps) {
  const data = useMemo(() => createEmptyStateAnimation({ color, surface }), [color, surface])
  return (
    <div className={cn('flex max-w-sm flex-col items-center text-center', className)}>
      <Lottie src={data} loop autoplay speed={speed} aria-hidden style={{ width: size, height: size }} />
      {title && <h3 className="mt-1 text-lg font-semibold text-neutral-900 dark:text-white">{title}</h3>}
      {description && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{description}</p>}
      {children ??
        (actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
            style={{ backgroundColor: color }}
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
            {actionLabel}
          </button>
        ))}
    </div>
  )
}
