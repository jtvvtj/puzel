/*
 * Origen: HyperUI — Tarjeta de producto: Product with image, title and price · Mark Mead
 * Licencia: MIT (permisiva)
 * Fuente: https://www.hyperui.dev/components/marketing/product-cards
 * Repositorio: https://github.com/markmead/hyperui
 * Agregado con Puzel. Ver CREDITS.md.
 */
export interface ProductCards1Props {
  /** Título */
  title?: string
  /** Precio */
  price?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards1({ title = "Limited Edition Sports Trainer", price = "$189.99", href = "#", className }: ProductCards1Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="group block overflow-hidden">
        <div className="relative h-87.5 sm:h-112.5">
          <img
            src="https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=1160"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-100 group-hover:opacity-0"
          />
          {" "}
          <img
            src="https://images.unsplash.com/photo-1523381140794-a1eef18a37c7?auto=format&fit=crop&q=80&w=1160"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-0 group-hover:opacity-100"
          />
        </div>
        <div className="relative bg-white pt-3">
          <h3 className="text-sm text-gray-700 group-hover:underline group-hover:underline-offset-4">
            {title}
          </h3>
          <p className="mt-1.5 tracking-wide text-gray-900">{price}</p>
        </div>
      </a>
    </div>
  )
}
