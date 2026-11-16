export interface CallToAction5Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function CallToAction5({ title = "Sign up now", description = "At a assumenda quas cum earum ut itaque commodi saepe rem aspernatur quam natus quis nihil quod, hic explicabo doloribus magnam neque, exercitationem eius sunt!", buttonText = "Get started", className }: CallToAction5Props) {
  return (
    <section className={className ? "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "py-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <div className="container mx-auto flex flex-col items-center justify-center p-4 space-y-8 md:p-10 md:px-24 xl:px-48">
        <h1 className="text-5xl font-bold leading-none text-center">{title}</h1>
        <p className="text-xl font-medium text-center">{description}</p>
        <div className="flex flex-col space-y-4 sm:space-y-0 sm:flex-row sm:space-x-8">
          <button className="px-8 py-3 text-lg font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
            {buttonText}
          </button>
          {" "}
          <button className="px-8 py-3 text-lg font-normal border rounded-sm bg-gray-800 dark:bg-gray-100 text-gray-50 dark:text-gray-900 border-gray-700 dark:border-gray-300">
            Learn more
          </button>
        </div>
      </div>
    </section>
  )
}
