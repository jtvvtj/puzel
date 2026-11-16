export interface Toggle3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Toggle3({ text = "Annually", className }: Toggle3Props) {
  return (
    <label
      htmlFor="Toggle3"
      className={className ? "inline-flex items-center p-2 rounded-md cursor-pointer text-gray-100 dark:text-gray-800 " + className : "inline-flex items-center p-2 rounded-md cursor-pointer text-gray-100 dark:text-gray-800"}
    >
      <input id="Toggle3" type="checkbox" className="hidden peer" />
      {" "}
      <span className="px-4 py-2 rounded-l-md bg-violet-600 dark:bg-violet-400 peer-checked:bg-gray-700 dark:peer-checked:bg-gray-300">
        Monthly
      </span>
      {" "}
      <span className="px-4 py-2 rounded-r-md bg-gray-700 dark:bg-gray-300 peer-checked:bg-violet-600 dark:peer-checked:bg-violet-400">
        {text}
      </span>
    </label>
  )
}
