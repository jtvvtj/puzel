import RandomLetterSwapPingPong from "./random-letter-swap-pingpong-anim"

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-6 bg-[#ff5941] text-white">
      <p className="text-xs uppercase tracking-[0.3em] text-white/80">Aleatorio · ida y vuelta</p>
      <div className="flex flex-col items-center gap-3 text-4xl font-semibold tracking-tight md:text-6xl">
        <RandomLetterSwapPingPong label="Explorar" className="cursor-pointer" />
        <RandomLetterSwapPingPong label="Colección" reverse={false} className="cursor-pointer" />
        <RandomLetterSwapPingPong label="Novedades" className="cursor-pointer" />
      </div>
    </div>
  )
}
