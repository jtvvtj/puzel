export interface Error1Props {
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Error1({ description = "But dont worry, you can find plenty of other things on our homepage.", buttonText = "Back to homepage", className }: Error1Props) {
  return (
    <section className={className ? "flex items-center h-full p-16 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex items-center h-full p-16 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col items-center justify-center px-5 mx-auto my-8">
        <div className="max-w-md text-center">
          <h2 className="mb-8 font-extrabold text-9xl text-gray-400 dark:text-gray-600">
            <span className="sr-only">Error</span>
            {" "}404
          </h2>
          <p className="text-2xl font-semibold md:text-3xl">Sorry, we couldn't find this page.</p>
          <p className="mt-4 mb-8 text-gray-600 dark:text-gray-400">{description}</p>
          <a
            rel="noopener noreferrer"
            href="#"
            className="px-8 py-3 font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
          >
            {buttonText}
          </a>
        </div>
      </div>
    </section>
  )
}
