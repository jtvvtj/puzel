import { VantaGlobe } from './globe'

export default function Demo() {
  return (
    <VantaGlobe className="min-h-screen">
      <div className="flex h-full min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <span className="rounded-full border border-white/30 bg-white/10 text-white/80 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur">
          Fondo animado · Vanta Globe
        </span>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white sm:text-6xl">Conectados en todo el mundo</h1>
        <p className="max-w-xl text-base text-white/75 sm:text-lg">Una red global que gira mientras tu equipo trabaja desde cualquier lugar.</p>
        <div className="flex gap-3">
          <a href="#" className="rounded-lg px-5 py-2.5 text-sm font-semibold bg-white text-neutral-900 hover:bg-white/90">Comenzar</a>
          <a href="#" className="rounded-lg border px-5 py-2.5 text-sm font-semibold border-white/40 text-white hover:bg-white/10">Ver más</a>
        </div>
      </div>
    </VantaGlobe>
  )
}
