import AnimatedGradient from "./animated-gradient-with-svg"

export default function Preview() {
  return (
    <div className="relative flex h-full min-h-[420px] w-full items-center justify-center overflow-hidden bg-white dark:bg-neutral-950">
      <AnimatedGradient
        colors={["#3B82F6", "#60A5FA", "#93C5FD", "#F472B6", "#A78BFA"]}
        speed={6}
        blur="medium"
      />
      <div className="relative z-10 px-6 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-700 dark:text-neutral-200">
          Degradado animado
        </p>
        <h3 className="mt-3 text-4xl font-semibold tracking-tight text-neutral-900 md:text-6xl dark:text-white">
          Color en movimiento
        </h3>
        <p className="mx-auto mt-4 max-w-md text-sm text-neutral-700 dark:text-neutral-300">
          Círculos SVG difuminados que flotan sin pausa detrás de tu contenido.
        </p>
      </div>
    </div>
  )
}
