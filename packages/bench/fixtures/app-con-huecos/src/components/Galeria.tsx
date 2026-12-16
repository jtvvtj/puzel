import { useEffect, useState } from 'react'

export function Galeria({ fotos }: { fotos: string[] }) {
  const [ancho, setAncho] = useState(window.innerWidth)
  useEffect(() => {
    const alCambiar = () => setAncho(window.innerWidth)
    window.addEventListener('resize', alCambiar)
  }, [])
  const columnas = ancho > 640 ? 'grid-cols-2' : 'grid-cols-1'
  return (
    <section>
      <h2 className="text-xl font-semibold">Productos destacados</h2>
      <div className={`mt-3 grid gap-3 ${columnas}`}>
        {fotos.map((src) => (
          <img key={src} src={src} className="rounded-lg" />
        ))}
      </div>
    </section>
  )
}
