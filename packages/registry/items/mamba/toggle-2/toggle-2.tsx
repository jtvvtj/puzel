export interface Toggle2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Toggle2({ text = "This", className }: Toggle2Props) {
  return (
    <label
      htmlFor="Toggle2"
      className={className ? "inline-flex items-center space-x-4 cursor-pointer text-gray-800 dark:text-gray-100 " + className : "inline-flex items-center space-x-4 cursor-pointer text-gray-800 dark:text-gray-100"}
    >
      <span>{text}</span>
      {" "}
      <span className="relative">
        <input id="Toggle2" type="checkbox" className="hidden peer" />
        <div className="w-10 h-4 rounded-full shadow-sm bg-gray-400 dark:bg-gray-600 peer-checked:bg-violet-600 dark:peer-checked:bg-violet-400" />
        <div className="absolute left-0 w-6 h-6 rounded-full shadow-sm -inset-y-1 peer-checked:right-0 peer-checked:left-auto bg-violet-600 dark:bg-violet-400" />
      </span>
      {" "}
      <span>That</span>
    </label>
  )
}
