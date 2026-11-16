import RandomLetterSwapForward from "./random-letter-swap-forward-anim"

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-6 bg-[#0015ff] text-white">
      <p className="text-xs uppercase tracking-[0.3em] text-white/70">Letras en orden aleatorio</p>
      <div className="flex flex-col items-center gap-3 text-4xl font-semibold tracking-tight md:text-6xl">
        <RandomLetterSwapForward label="Diseño" className="cursor-pointer" />
        <RandomLetterSwapForward label="Movimiento" reverse={false} className="cursor-pointer" />
        <RandomLetterSwapForward label="Tipografía" className="cursor-pointer" />
      </div>
    </div>
  )
}
