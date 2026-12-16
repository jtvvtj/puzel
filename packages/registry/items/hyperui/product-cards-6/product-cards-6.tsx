export interface ProductCards6Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Imagen (URL) */
  image?: string
  /** Precio */
  price?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards6({ title = "Robot Toy", buttonText = "Add to Cart", image = "https://images.unsplash.com/photo-1599481238640-4c1288750d7a?auto=format&fit=crop&q=80&w=1160", price = "$14.99", href = "#", className }: ProductCards6Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="group relative block overflow-hidden">
        <button className="absolute end-4 top-4 z-10 rounded-full bg-white p-1.5 text-gray-900 transition hover:text-gray-900/75">
          <span className="sr-only">Wishlist</span>
          {" "}
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="size-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
            />
          </svg>
        </button>
        {" "}
        <img
          src={image}
          alt=""
          className="h-64 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-72"
        />
        <div className="relative border border-gray-100 bg-white p-6">
          <span className="bg-yellow-400 px-3 py-1.5 text-xs font-medium whitespace-nowrap">New</span>
          <h3 className="mt-4 text-lg font-medium text-gray-900">{title}</h3>
          <p className="mt-1.5 text-sm text-gray-700">{price}</p>
          <form className="mt-4">
            <button className="block w-full rounded-sm bg-yellow-400 p-4 text-sm font-medium transition hover:scale-105">
              {buttonText}
            </button>
          </form>
        </div>
      </a>
    </div>
  )
}
