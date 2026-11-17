import { LottieLoader } from './lottie-loader'

export default function Demo() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-10">
      <LottieLoader label="Cargando tus proyectos…" />
      <LottieLoader variant="dots" color="#0ea5e9" label="Sincronizando" />
      <div className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <LottieLoader size={36} label="" color="#16a34a" trackColor="#dcfce7" speed={1.3} />
        <div className="text-left">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">Procesando pago</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">No cierres esta ventana</p>
        </div>
      </div>
    </div>
  )
}
