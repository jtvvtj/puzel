export interface CallToAction1Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function CallToAction1({ title = "Nobis a dolores, quia sit ad quasi dolorem in?", buttonText = "Contact", className }: CallToAction1Props) {
  return (
    <section className={className ? "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <div className="container mx-auto flex flex-col items-center justify-center p-4 space-y-8 md:p-10 lg:space-y-0 lg:flex-row lg:justify-between">
        <h1 className="text-3xl font-semibold leading-tight text-center lg:text-left">{title}</h1>
        <button className="px-8 py-3 text-lg font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
          {buttonText}
        </button>
      </div>
    </section>
  )
}
