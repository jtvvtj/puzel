import { useMemo, useRef, useState } from 'react'
import { Lottie, type LottieHandle } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { createOrbAnimation } from './animation'

export type LottiePlayerProps = {
  /** JSON de Lottie (objeto ya parseado) o URL a un .json. Sin valor muestra la animación de ejemplo. */
  animationData?: object | string
  /** Repetir en bucle */
  loop?: boolean
  /** Reproducir al montar */
  autoplay?: boolean
  /** Velocidad de reproducción (1 = normal) */
  speed?: number
  /** Tamaño en px (ancho y alto) */
  size?: number
  /** Mostrar controles de reproducción */
  controls?: boolean
  /** Colores de la animación de ejemplo */
  color?: string
  accent?: string
  /** Texto accesible */
  label?: string
  className?: string
  onComplete?: () => void
}

const SPEEDS = [0.5, 1, 2]

/** Player genérico sobre lottie-react: bucle, autoplay, velocidad y controles opcionales. */
export function LottiePlayer({
  animationData,
  loop = true,
  autoplay = true,
  speed = 1,
  size = 240,
  controls = false,
  color = '#6366f1',
  accent = '#22d3ee',
  label = 'Animación',
  className,
  onComplete,
}: LottiePlayerProps) {
  const fallback = useMemo(() => createOrbAnimation({ color, accent }), [color, accent])
  const src = animationData ?? fallback
  const ref = useRef<LottieHandle>(null)
  const [playing, setPlaying] = useState(autoplay)
  const [localSpeed, setLocalSpeed] = useState<number | null>(null)
  const effectiveSpeed = localSpeed ?? speed

  const toggle = () => {
    if (playing) ref.current?.pause()
    else ref.current?.play()
    setPlaying(!playing)
  }

  return (
    <div className={cn('inline-flex flex-col items-center gap-3', className)}>
      <Lottie
        src={src}
        loop={loop}
        autoplay={autoplay}
        speed={effectiveSpeed}
        lottieRef={ref}
        role="img"
        aria-label={label}
        style={{ width: size, height: size }}
        subscriptions={{
          complete: () => {
            if (!loop) setPlaying(false)
            onComplete?.()
          },
          play: () => setPlaying(true),
          pause: () => setPlaying(false),
        }}
      />
      {controls && (
        <div className="flex items-center gap-1 rounded-full border border-neutral-200 bg-white/80 p-1 text-sm shadow-sm backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/80">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pausar' : 'Reproducir'}
            className="grid size-8 place-items-center rounded-full bg-neutral-900 text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            {playing ? (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
              </svg>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              ref.current?.stop()
              setPlaying(false)
            }}
            aria-label="Detener"
            className="grid size-8 place-items-center rounded-full text-neutral-700 transition hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          </button>
          <span className="mx-1 h-5 w-px bg-neutral-200 dark:bg-neutral-700" />
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setLocalSpeed(s)}
              aria-pressed={effectiveSpeed === s}
              className={cn(
                'h-8 rounded-full px-2.5 font-medium tabular-nums transition',
                effectiveSpeed === s
                  ? 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-white'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white',
              )}
            >
              {s}×
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
