export interface ProductCards2Props {
  /** Título */
  title?: string
  /** Etiqueta */
  label?: string
  /** Precio */
  price?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards2({ title = "Limited Edition Sports Trainer", label = "6 Colors", price = "$189.99", href = "#", className }: ProductCards2Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="group block overflow-hidden">
        <div className="relative h-87.5 sm:h-112.5">
          <img
            src="https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&q=80&w=1160"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-100 group-hover:opacity-0"
          />
          {" "}
          <img
            src="https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&q=80&w=1160"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-0 group-hover:opacity-100"
          />
        </div>
        <div className="relative bg-white pt-3">
          <h3 className="text-sm text-gray-700 group-hover:underline group-hover:underline-offset-4">
            {title}
          </h3>
          <div className="mt-1.5 flex items-center justify-between text-gray-900">
            <p className="tracking-wide">{price}</p>
            <p className="text-xs tracking-wide uppercase">{label}</p>
          </div>
        </div>
      </a>
    </div>
  )
}
