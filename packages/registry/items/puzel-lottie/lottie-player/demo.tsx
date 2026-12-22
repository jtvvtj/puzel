import { LottiePlayer } from './lottie-player'

export default function Demo() {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <LottiePlayer controls size={220} label="Orbe animado de ejemplo" />
      <p className="max-w-xs text-sm text-neutral-600 dark:text-neutral-400">
        Pásale cualquier JSON de Lottie en <code className="rounded bg-neutral-100 px-1 dark:bg-neutral-800">animationData</code> y controla bucle, autoplay y velocidad.
      </p>
    </div>
  )
}
