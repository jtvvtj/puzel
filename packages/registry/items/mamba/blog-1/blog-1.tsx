export interface Blog1Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Imagen (URL) */
  image?: string
  /** Etiqueta */
  label?: string
  /** Tiempo de lectura */
  readTime?: string
  /** Autor */
  author?: string
  /** Enlace */
  href?: string
  /** Clase CSS */
  className?: string
}

export function Blog1({ title = "Lorem ipsum dolor sit.", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Iste, reprehenderit adipisci tempore voluptas laborum quod.", image = "https://picsum.photos/seed/mamba12/640/480", label = "Label", readTime = "3 min read", author = "Leroy Jenkins", href = "#", className }: Blog1Props) {
  return (
    <div className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <div className="container grid grid-cols-12 mx-auto bg-gray-50 dark:bg-gray-900">
        <div
          className="bg-no-repeat bg-cover bg-gray-700 col-span-full lg:col-span-4"
          style={{ backgroundImage: `url('${image}')`, backgroundPosition: "center center", backgroundBlendMode: "multiply", backgroundSize: "cover" }}
        />
        <div className="flex flex-col p-6 col-span-full row-span-full lg:col-span-8 lg:p-10">
          <div className="flex justify-start">
            <span className="px-2 py-1 text-xs rounded-full bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
              {label}
            </span>
          </div>
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="flex-1 pt-2">{description}</p>
          <a
            rel="noopener noreferrer"
            href={href}
            className="inline-flex items-center pt-2 pb-6 space-x-2 text-sm text-violet-600 dark:text-violet-400"
          >
            <span className="">Read more</span>
            {" "}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="w-4 h-4"
            >
              <path
                fillRule="evenodd"
                d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </a>
          <div className="flex items-center justify-between pt-2">
            <div className="flex space-x-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="w-5 h-5 text-gray-600 dark:text-gray-400"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z"
                  clipRule="evenodd"
                />
              </svg>
              {" "}
              <span className="self-center text-sm">{author}</span>
            </div>
            <span className="text-xs">{readTime}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
