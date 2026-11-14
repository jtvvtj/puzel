export interface Modal3Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Modal3({ title = "Quis vel eros donec ac odio tempor.", buttonText = "Cancel", className }: Modal3Props) {
  return (
    <div className={className ? "flex flex-col max-w-md gap-2 p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex flex-col max-w-md gap-2 p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <h2 className="text-xl font-semibold leading-tight tracking-wide">{title}</h2>
      <p className="flex-1 text-gray-600 dark:text-gray-400">
        Aenean sed adipiscing diam donec adipiscing tristique risus. Donec pretium vulputate sapien nec sagittis aliquam malesuada.{" "}
        <a
          href="#"
          rel="noopener noreferrer"
          className="font-semibold text-violet-600 dark:text-violet-400"
        >
          Learn more
        </a>
      </p>
      <div className="flex flex-col justify-center gap-3 mt-6 sm:flex-row">
        <button className="px-6 py-2 rounded-xs">{buttonText}</button>
        {" "}
        <button className="px-6 py-2 rounded-xs shadow-xs bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
          Agree
        </button>
      </div>
    </div>
  )
}
