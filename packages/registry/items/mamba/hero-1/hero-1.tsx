export interface Hero1Props {
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Hero1({ description = "Cupiditate minima voluptate temporibus quia? Architecto beatae esse ab amet vero eaque explicabo!", buttonText = "Get started", className }: Hero1Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container mx-auto flex flex-col items-center px-4 py-16 text-center md:py-32 md:px-10 lg:px-32 xl:max-w-3xl">
        <h1 className="text-4xl font-bold leading-none sm:text-5xl">
          Quisquam necessita vel{" "}
          <span className="text-violet-600 dark:text-violet-400">laborum doloribus</span>
          {" "}delectus
        </h1>
        <p className="px-8 mt-8 mb-12 text-lg">{description}</p>
        <div className="flex flex-wrap justify-center">
          <button className="px-8 py-3 m-2 text-lg font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
            {buttonText}
          </button>
          {" "}
          <button className="px-8 py-3 m-2 text-lg border rounded-sm text-gray-900 dark:text-gray-50 border-gray-300 dark:border-gray-700">
            Learn more
          </button>
        </div>
      </div>
    </section>
  )
}
