export interface Blog3Props {
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Avatar (URL) */
  avatar?: string
  /** Fecha */
  date?: string
  /** Autor */
  author?: string
  /** Clase CSS */
  className?: string
}

export function Blog3({ description = "Tamquam ita veritas res equidem. Ea in ad expertus paulatim poterunt. Imo volo aspi novi tur. Ferre hic neque vulgo hae athei spero. Tantumdem naturales excaecant notaverim etc cau perfacile occurrere. Loco visa to du huic at in dixi aër.", buttonText = "Javascript", avatar = "https://picsum.photos/seed/mamba14/50/50", date = "Jun 1, 2020", author = "Leroy Jenkins", className }: Blog3Props) {
  return (
    <div className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container max-w-4xl px-10 py-6 mx-auto rounded-lg shadow-xs bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600 dark:text-gray-400">{date}</span>
          {" "}
          <a
            rel="noopener noreferrer"
            href="#"
            className="px-2 py-1 font-bold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
          >
            {buttonText}
          </a>
        </div>
        <div className="mt-3">
          <a rel="noopener noreferrer" href="#" className="text-2xl font-bold hover:underline">
            Nos creasse pendere crescit angelos etc
          </a>
          <p className="mt-2">{description}</p>
        </div>
        <div className="flex items-center justify-between mt-4">
          <a
            rel="noopener noreferrer"
            href="#"
            className="hover:underline text-violet-600 dark:text-violet-400"
          >
            Read more
          </a>
          <div>
            <a rel="noopener noreferrer" href="#" className="flex items-center">
              <img
                src={avatar}
                alt="avatar"
                className="object-cover w-10 h-10 mx-4 rounded-full bg-gray-500"
              />
              {" "}
              <span className="hover:underline text-gray-600 dark:text-gray-400">{author}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
