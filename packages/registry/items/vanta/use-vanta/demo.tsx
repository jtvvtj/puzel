import { useState } from 'react'
import { VANTA_EFFECTS, VantaBackground, type VantaEffectName } from './use-vanta'

export default function Demo() {
  const [effect, setEffect] = useState<VantaEffectName>('net')
  return (
    <VantaBackground effect={effect} className="min-h-screen">
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-white drop-shadow sm:text-5xl">Un fondo, doce efectos</h1>
        <p className="max-w-lg text-white/80 drop-shadow">
          <code className="rounded bg-black/30 px-1.5 py-0.5">useVanta()</code> monta cualquier efecto de Vanta.js y lo destruye al desmontar.
        </p>
        <div className="flex max-w-2xl flex-wrap justify-center gap-2">
          {VANTA_EFFECTS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setEffect(name)}
              className={
                'rounded-full border px-3 py-1 text-sm font-medium backdrop-blur transition ' +
                (name === effect ? 'border-white bg-white text-neutral-900' : 'border-white/40 bg-black/20 text-white hover:bg-white/15')
              }
            >
              {name}
            </button>
          ))}
        </div>
      </div>
    </VantaBackground>
  )
}
