import LetterSwapForward from "./letter-swap-forward-anim"

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-6 text-neutral-900 dark:text-neutral-100">
      <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Pasa el cursor</p>
      <div className="flex flex-col items-center gap-3 text-4xl font-semibold tracking-tight md:text-6xl">
        <LetterSwapForward label="Proyectos" staggerFrom="first" className="cursor-pointer" />
        <LetterSwapForward label="Estudio" reverse={false} staggerFrom="center" className="cursor-pointer" />
        <LetterSwapForward label="Contacto" staggerFrom="last" className="cursor-pointer text-[#ff5941]" />
      </div>
    </div>
  )
}
