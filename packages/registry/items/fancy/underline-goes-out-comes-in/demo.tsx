import GoesOutComesInUnderline from "./underline-goes-out-comes-in"

const enlaces = ["Inicio", "Trabajos", "Sobre nosotros", "Contacto"]

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-8 text-neutral-900 dark:text-neutral-100">
      <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Sale y vuelve a entrar</p>
      <nav className="flex flex-col items-center gap-4 text-3xl font-medium md:flex-row md:gap-10 md:text-4xl">
        {enlaces.map((enlace) => (
          <GoesOutComesInUnderline key={enlace} as="a" className="cursor-pointer">
            {enlace}
          </GoesOutComesInUnderline>
        ))}
      </nav>
    </div>
  )
}
