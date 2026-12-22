import { LottieCelebration } from './lottie-celebration'

export default function Demo() {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-gradient-to-b from-amber-50 to-white px-8 pb-8 dark:border-neutral-800 dark:from-amber-950/30 dark:to-neutral-900">
      <LottieCelebration title="¡Nivel 10 desbloqueado!" message="Ganaste la insignia «Constancia» y 500 puntos para canjear." replayLabel="Celebrar otra vez" />
    </div>
  )
}
