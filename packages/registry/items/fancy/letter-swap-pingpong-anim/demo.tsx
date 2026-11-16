import LetterSwapPingPong from "./letter-swap-pingpong-anim"

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-6 text-neutral-900 dark:text-neutral-100">
      <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Pasa el cursor (ida y vuelta)</p>
      <div className="flex flex-col items-center gap-3 text-4xl font-semibold tracking-tight md:text-6xl">
        <LetterSwapPingPong label="Inicio" staggerFrom="first" className="cursor-pointer" />
        <LetterSwapPingPong label="Servicios" staggerFrom="center" className="cursor-pointer" />
        <LetterSwapPingPong label="Hablemos" staggerFrom="last" reverse={false} className="cursor-pointer text-[#0015ff] dark:text-[#7c8cff]" />
      </div>
    </div>
  )
}
