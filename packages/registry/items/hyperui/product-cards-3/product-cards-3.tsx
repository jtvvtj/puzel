export interface ProductCards3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Precio */
  price?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards3({ title = "Small Headphones", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Quasi nobis, quia soluta quisquam voluptatem nemo.", image = "https://images.unsplash.com/photo-1592921870789-04563d55041c?auto=format&fit=crop&q=80&w=1160", price = "$299", href = "#", className }: ProductCards3Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="group block">
        <img
          src={image}
          alt=""
          className="h-87.5 w-full object-cover sm:h-112.5"
        />
        <div className="mt-3 flex justify-between text-sm">
          <div>
            <h3 className="text-gray-900 group-hover:underline group-hover:underline-offset-4">
              {title}
            </h3>
            <p className="mt-1.5 text-xs text-pretty text-gray-500">{description}</p>
          </div>
          <p className="text-gray-900">{price}</p>
        </div>
      </a>
    </div>
  )
}
