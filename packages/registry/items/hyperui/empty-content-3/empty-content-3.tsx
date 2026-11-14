export interface EmptyContent3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function EmptyContent3({ title = "Coming soon!", description = "We're working on something exciting. Be the first to know when it launches.", buttonText = "Notify Me", className }: EmptyContent3Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="max-w-md text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-4 text-pretty text-gray-700 dark:text-gray-200">{description}</p>
        <form className="mt-6 space-y-2">
          <input
            type="email"
            placeholder="your@email.com"
            className="w-full rounded-lg border-gray-300 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
          {" "}
          <button className="block w-full rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700">
            {buttonText}
          </button>
        </form>
        <p className="mt-6 text-sm text-gray-700 dark:text-gray-200">
          We'll let you know the moment it's available.
        </p>
      </div>
    </div>
  )
}
