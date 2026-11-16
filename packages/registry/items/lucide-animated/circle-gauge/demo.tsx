import { useEffect, useRef } from 'react'
import { CircleGaugeIcon, type CircleGaugeIconHandle } from '@reg/lucide-animated/circle-gauge/circle-gauge'

/** Ícono animado en grande: se anima solo cada pocos segundos y también al pasar el cursor. */
export default function Demo() {
  const ref = useRef<CircleGaugeIconHandle>(null)

  useEffect(() => {
    let stop: ReturnType<typeof setTimeout> | undefined
    const play = () => {
      ref.current?.startAnimation()
      stop = setTimeout(() => ref.current?.stopAnimation(), 1200)
    }
    const first = setTimeout(play, 300)
    const loop = setInterval(play, 2600)
    return () => {
      clearTimeout(first)
      clearInterval(loop)
      if (stop) clearTimeout(stop)
    }
  }, [])

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid size-28 place-items-center rounded-2xl border border-border bg-card text-foreground shadow-sm">
        <CircleGaugeIcon
          ref={ref}
          size={64}
          onMouseEnter={() => ref.current?.startAnimation()}
          onMouseLeave={() => ref.current?.stopAnimation()}
        />
      </div>
      <span className="font-mono text-xs text-muted-foreground">circle-gauge</span>
    </div>
  )
}
