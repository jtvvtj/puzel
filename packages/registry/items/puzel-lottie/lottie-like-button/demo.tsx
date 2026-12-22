import { LottieLikeButton } from './lottie-like-button'

export default function Demo() {
  return (
    <article className="w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="h-40 bg-gradient-to-br from-rose-200 via-orange-100 to-amber-100 dark:from-rose-900/60 dark:via-orange-900/40 dark:to-amber-900/30" />
      <div className="p-4">
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">Atardecer en Valparaíso</p>
        <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">@camila.fotos · hace 2 h</p>
        <div className="mt-3 flex items-center gap-2">
          <LottieLikeButton count={1284} />
          <span className="text-xs text-neutral-500 dark:text-neutral-400">Toca el corazón</span>
        </div>
      </div>
    </article>
  )
}
