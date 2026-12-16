export interface ProductCards7Props {
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function ProductCards7({ description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Amet officia rem vel voluptatum in eum vitae aliquid at sed dignissimos.", image = "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&q=80&w=1160", href = "#", className }: ProductCards7Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <a href={href} className="relative block rounded-se-3xl border border-gray-100">
        <span className="absolute -top-px -right-px rounded-se-3xl rounded-es-3xl bg-rose-600 px-6 py-4 font-medium tracking-widest text-white uppercase">
          Save 10%
        </span>
        {" "}
        <img
          src={image}
          alt=""
          className="h-80 w-full rounded-se-3xl object-cover"
        />
        <div className="p-4 text-center">
          <strong className="text-xl font-medium text-gray-900">Aloe Vera</strong>
          <p className="mt-2 text-pretty text-gray-700">{description}</p>
          <span className="mt-4 block rounded-md border border-indigo-900 bg-indigo-900 px-5 py-3 text-sm font-medium tracking-widest text-white uppercase transition-colors hover:bg-white hover:text-indigo-900">
            Buy now
          </span>
        </div>
      </a>
    </div>
  )
}
