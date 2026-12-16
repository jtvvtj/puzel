export interface ProductCards4Props {
  /** Título */
  title?: string
  /** Imagen (URL) */
  image?: string
  /** Precio */
  price?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards4({ title = "Simple Watch", image = "https://images.unsplash.com/photo-1592921870789-04563d55041c?auto=format&fit=crop&q=80&w=1160", price = "$150", href = "#", className }: ProductCards4Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="group block">
        <img
          src={image}
          alt=""
          className="aspect-square w-full rounded-sm object-cover"
        />
        <div className="mt-3">
          <h3 className="font-medium text-gray-900 group-hover:underline group-hover:underline-offset-4">
            {title}
          </h3>
          <p className="mt-1 text-sm text-gray-700">{price}</p>
        </div>
      </a>
    </div>
  )
}
