import { useMemo, useState } from 'react'
import { Lottie } from 'lottie-react'
import { cn } from '@reg/lib/utils'
import { HEART_SVG_PATH, createLikeAnimation } from './animation'

export type LottieLikeButtonProps = {
  /** Estado inicial */
  defaultLiked?: boolean
  /** Contador inicial (sin contar el propio "me gusta") */
  count?: number
  /** Mostrar contador */
  showCount?: boolean
  /** Color del corazón */
  color?: string
  /** Color de las partículas */
  accent?: string
  /** Tamaño del corazón en px */
  size?: number
  /** Texto accesible */
  label?: string
  onChange?: (liked: boolean) => void
  className?: string
}

/** Botón "me gusta" con corazón que explota en partículas al marcarlo. */
export function LottieLikeButton({
  defaultLiked = false,
  count = 128,
  showCount = true,
  color = '#f43f5e',
  accent = '#fb923c',
  size = 40,
  label = 'Me gusta',
  onChange,
  className,
}: LottieLikeButtonProps) {
  const data = useMemo(() => createLikeAnimation({ color, accent }), [color, accent])
  const [liked, setLiked] = useState(defaultLiked)
  // cada "me gusta" nuevo vuelve a montar la animación para reproducirla desde cero
  const [run, setRun] = useState(0)
  // la animación dibuja el corazón a ~1/3 del lienzo: se agranda el lienzo para no recortar la explosión
  const canvas = size * 2.6
  const total = count + (liked ? 1 : 0)

  const toggle = () => {
    const next = !liked
    setLiked(next)
    if (next) setRun((r) => r + 1)
    onChange?.(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={liked}
      aria-label={label}
      className={cn(
        'group inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-sm font-semibold tabular-nums transition select-none',
        liked ? '' : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800',
        className,
      )}
      style={liked ? { color } : undefined}
    >
      <span className="relative grid place-items-center" style={{ width: size, height: size }}>
        {liked && run > 0 ? (
          <Lottie
            key={run}
            src={data}
            loop={false}
            autoplay
            aria-hidden
            className="pointer-events-none absolute"
            style={{ width: canvas, height: canvas }}
          />
        ) : (
          <svg viewBox="-40 -40 80 80" aria-hidden style={{ width: size * 0.92, height: size * 0.92 }} className="transition group-active:scale-90">
            <path d={HEART_SVG_PATH} fill={liked ? color : 'none'} stroke={liked ? color : 'currentColor'} strokeWidth={6} strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {showCount && <span>{total.toLocaleString('es')}</span>}
    </button>
  )
}
