import { LottieEmptyState } from './lottie-empty-state'

export default function Demo() {
  return (
    <div className="w-full max-w-lg rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-10 dark:border-neutral-700 dark:bg-neutral-900">
      <LottieEmptyState
        className="mx-auto"
        title="Tu bandeja está vacía"
        description="No tienes pedidos pendientes. Cuando un cliente compre, lo verás aquí al instante."
        actionLabel="Compartir mi tienda"
      />
    </div>
  )
}
