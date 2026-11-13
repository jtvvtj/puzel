import { useEffect, useRef } from 'react'
import { CircleHelpIcon, type CircleHelpIconHandle } from '@reg/lucide-animated/circle-help/circle-help'

/** Ícono animado en grande: se anima solo cada pocos segundos y también al pasar el cursor. */
export default function Demo() {
  const ref = useRef<CircleHelpIconHandle>(null)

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
        <CircleHelpIcon
          ref={ref}
          size={64}
          onMouseEnter={() => ref.current?.startAnimation()}
          onMouseLeave={() => ref.current?.stopAnimation()}
        />
      </div>
      <span className="font-mono text-xs text-muted-foreground">circle-help</span>
    </div>
  )
}
