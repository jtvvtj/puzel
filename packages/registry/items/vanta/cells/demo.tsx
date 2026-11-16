import { VantaCells } from './cells'

export default function Demo() {
  return (
    <VantaCells className="min-h-screen">
      <div className="flex h-full min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="rounded-full border border-neutral-900/20 bg-white/40 text-neutral-800 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur">
          Fondo animado · Vanta Cells
        </span>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-neutral-900 sm:text-6xl">Biología digital</h1>
        <p className="max-w-xl text-base text-neutral-700 sm:text-lg">Un tejido de células que se reorganiza sin parar detrás de tu contenido.</p>
        <div className="flex gap-3">
          <a href="#" className="rounded-lg px-5 py-2.5 text-sm font-semibold bg-neutral-900 text-white hover:bg-neutral-800">Comenzar</a>
          <a href="#" className="rounded-lg border px-5 py-2.5 text-sm font-semibold border-neutral-900/30 text-neutral-900 hover:bg-neutral-900/5">Ver más</a>
        </div>
      </div>
    </VantaCells>
  )
}
