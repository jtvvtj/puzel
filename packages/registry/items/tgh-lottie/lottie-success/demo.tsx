import { LottieSuccess } from './lottie-success'

export default function Demo() {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white px-8 py-8 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <LottieSuccess title="¡Reserva confirmada!" message="Mesa para 4 el viernes a las 21:00. Te llegará un recordatorio por WhatsApp." actionLabel="Ver mi reserva" />
    </div>
  )
}
