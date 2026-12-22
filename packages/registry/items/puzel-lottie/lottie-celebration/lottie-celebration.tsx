import { useMemo, useState } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { CELEBRATION_COLORS, createCelebrationAnimation } from './animation'

export type LottieCelebrationProps = {
  /** Título */
  title?: string
  /** Mensaje */
  message?: string
  /** Color de la estrella y la onda */
  starColor?: string
  /** Colores del confeti */
  color1?: string
  color2?: string
  color3?: string
  color4?: string
  /** Cantidad de confeti */
  pieces?: number
  /** Tamaño de la animación en px */
  size?: number
  /** Repetir en bucle */
  loop?: boolean
  /** Texto del botón para repetir (vacío = sin botón) */
  replayLabel?: string
  /** Velocidad (1 = normal) */
  speed?: number
  className?: string
}

/** Celebración con confeti y estrella para logros, metas o compras completadas. */
export function LottieCelebration({
  title = '¡Meta alcanzada!',
  message = 'Completaste 30 días seguidos de entrenamiento. ¡Sigue así!',
  starColor = '#f59e0b',
  color1 = CELEBRATION_COLORS[0],
  color2 = CELEBRATION_COLORS[2],
  color3 = CELEBRATION_COLORS[3],
  color4 = CELEBRATION_COLORS[4],
  pieces = 28,
  size = 260,
  loop = false,
  replayLabel = '¡Otra vez!',
  speed = 1,
  className,
}: LottieCelebrationProps) {
  const data = useMemo(
    () => createCelebrationAnimation({ colors: [color1!, color2!, color3!, color4!], star: starColor, pieces }),
    [color1, color2, color3, color4, starColor, pieces],
  )
  const [run, setRun] = useState(0)
  return (
    <div className={cn('flex max-w-sm flex-col items-center text-center', className)}>
      <Lottie key={run} src={data} loop={loop} autoplay speed={speed} role="img" aria-label="Celebración" style={{ width: size, height: size }} />
      {title && <h3 className="-mt-6 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">{title}</h3>}
      {message && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{message}</p>}
      {replayLabel && (
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="mt-5 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {replayLabel}
        </button>
      )}
    </div>
  )
}
