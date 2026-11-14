export interface Modal2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Modal2({ title = "Aut fuga esse quasi id dicta dolorem?", description = "Vero mollitia, accusantium deserunt fugiat obcaecati aperiam a, libero soluta asperiores sed quis incidunt.", buttonText = "Continue", className }: Modal2Props) {
  return (
    <div className={className ? "flex flex-col max-w-md gap-2 p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex flex-col max-w-md gap-2 p-6 rounded-md shadow-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <h2 className="text-xl font-semibold leading-tight tracking-wide">{title}</h2>
      <p className="flex-1 text-gray-600 dark:text-gray-400">{description}</p>
      <div className="flex flex-col justify-between gap-6 mt-6 sm:flex-row">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            name="showAgain"
            id="showAgain"
            className="rounded-xs focus:ring-violet-600 dark:focus:ring-violet-400 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-2 accent-violet-600 dark:accent-violet-400"
          />
          {" "}
          <label
            htmlFor="showAgain"
            className="text-sm cursor-pointer text-gray-600 dark:text-gray-400"
          >
            Don't show this again
          </label>
        </div>
        <button className="px-6 py-2 rounded-xs shadow-xs bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
          {buttonText}
        </button>
      </div>
    </div>
  )
}
