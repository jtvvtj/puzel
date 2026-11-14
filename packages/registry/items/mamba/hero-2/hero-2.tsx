export interface Hero2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Hero2({ title = "Provident blanditiis cum exercitationem", description = "Cupiditate minima voluptate temporibus quia? Architecto beatae esse ab amet vero eaque explicabo!", buttonText = "Get started", className }: Hero2Props) {
  return (
    <section className={className}>
      <div className="bg-violet-600 dark:bg-violet-400">
        <div className="container flex flex-col items-center px-4 py-16 pb-24 mx-auto text-center lg:pb-56 md:py-32 md:px-10 lg:px-32 text-custom-dark">
          <h1 className="text-5xl font-bold leading-none sm:text-6xl xl:max-w-3xl text-gray-50 dark:text-gray-900">
            {title}
          </h1>
          <p className="mt-6 mb-8 text-lg sm:mb-12 xl:max-w-3xl text-gray-50 dark:text-gray-900">
            {description}
          </p>
          <div className="flex flex-wrap justify-center">
            <button
              type="button"
              className="px-8 py-3 m-2 text-lg font-semibold rounded-sm bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"
            >
              {buttonText}
            </button>
            {" "}
            <button
              type="button"
              className="px-8 py-3 m-2 text-lg border rounded-sm border-gray-300 dark:border-gray-700 text-gray-50 dark:text-gray-900"
            >
              Learn more
            </button>
          </div>
        </div>
      </div>
      <img
        src="https://picsum.photos/seed/mamba64/480/320"
        alt=""
        className="w-5/6 mx-auto mb-12 -mt-20 bg-gray-500 rounded-lg shadow-md lg:-mt-40"
      />
    </section>
  )
}
