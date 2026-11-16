import ComesInGoesOutUnderline from "./underline-comes-in-goes-out"

const enlaces = ["Inicio", "Trabajos", "Sobre nosotros", "Contacto"]

export default function Preview() {
  return (
    <div className="flex w-full max-w-3xl rounded-3xl px-10 py-14 flex-col items-center justify-center gap-8 text-neutral-900 dark:text-neutral-100">
      <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Entra y sale</p>
      <nav className="flex flex-col items-center gap-4 text-3xl font-medium md:flex-row md:gap-10 md:text-4xl">
        {enlaces.map((enlace) => (
          <ComesInGoesOutUnderline key={enlace} as="a" className="cursor-pointer">
            {enlace}
          </ComesInGoesOutUnderline>
        ))}
      </nav>
    </div>
  )
}
