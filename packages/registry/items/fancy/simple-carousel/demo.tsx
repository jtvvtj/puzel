import SimpleCarousel from "./simple-carousel"

const tarjetas = [
  { titulo: "Tipografía", texto: "Familias variables y escalas fluidas.", color: "#ff5941" },
  { titulo: "Color", texto: "Paletas con contraste accesible.", color: "#0015ff" },
  { titulo: "Movimiento", texto: "Animaciones con física de muelle.", color: "#111111" },
  { titulo: "Retícula", texto: "Composición en 12 columnas.", color: "#ffa500" },
  { titulo: "Iconos", texto: "Trazos coherentes de 2 px.", color: "#16a34a" },
  { titulo: "Sonido", texto: "Microinteracciones con feedback.", color: "#9333ea" },
]

export default function Preview() {
  return (
    <div className="flex h-full min-h-[420px] w-full flex-col items-center justify-center gap-8 overflow-hidden bg-[#f5f5f5] dark:bg-neutral-950">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Arrastra o pasa el cursor</p>
        <h3 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white">Sistema de diseño</h3>
      </div>
      <SimpleCarousel
        className="w-full"
        baseVelocity={6}
        repeat={4}
        draggable
        grabCursor
        slowdownOnHover
        slowDownFactor={0.2}
        direction="left"
      >
        {tarjetas.map((t) => (
          <div
            key={t.titulo}
            className="mx-3 flex h-44 w-56 shrink-0 select-none flex-col justify-between rounded-2xl p-5 text-white shadow-lg"
            style={{ backgroundColor: t.color }}
          >
            <span className="text-xs uppercase tracking-widest text-white/70">Módulo</span>
            <div>
              <p className="text-2xl font-semibold">{t.titulo}</p>
              <p className="mt-1 text-sm text-white/80">{t.texto}</p>
            </div>
          </div>
        ))}
      </SimpleCarousel>
    </div>
  )
}
