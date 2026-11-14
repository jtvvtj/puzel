export interface Toggle4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Toggle4({ text = "OFF", className }: Toggle4Props) {
  return (
    <label
      htmlFor="Toggle4"
      className={className ? "inline-flex items-center p-1 cursor-pointer bg-gray-700 dark:bg-gray-300 text-gray-100 dark:text-gray-800 " + className : "inline-flex items-center p-1 cursor-pointer bg-gray-700 dark:bg-gray-300 text-gray-100 dark:text-gray-800"}
    >
      <input id="Toggle4" type="checkbox" className="hidden peer" />
      {" "}
      <span className="px-4 py-2 bg-gray-400 dark:bg-gray-600 peer-checked:bg-gray-700 dark:peer-checked:bg-gray-300">
        {text}
      </span>
      {" "}
      <span className="px-4 py-2 bg-gray-700 dark:bg-gray-300 peer-checked:bg-violet-600 dark:peer-checked:bg-violet-400">
        ON
      </span>
    </label>
  )
}
