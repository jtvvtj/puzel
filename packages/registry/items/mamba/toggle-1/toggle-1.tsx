export interface Toggle1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Toggle1({ text = "Right", className }: Toggle1Props) {
  return (
    <label
      htmlFor="Toggle1"
      className={className ? "inline-flex items-center space-x-4 cursor-pointer text-gray-800 dark:text-gray-100 " + className : "inline-flex items-center space-x-4 cursor-pointer text-gray-800 dark:text-gray-100"}
    >
      <span>Left</span>
      {" "}
      <span className="relative">
        <input id="Toggle1" type="checkbox" className="hidden peer" />
        <div className="w-10 h-6 rounded-full shadow-inner bg-gray-600 dark:bg-gray-400 peer-checked:bg-violet-600 dark:peer-checked:bg-violet-400" />
        <div className="absolute inset-y-0 left-0 w-4 h-4 m-1 rounded-full shadow-sm peer-checked:right-0 peer-checked:left-auto bg-gray-100 dark:bg-gray-800" />
      </span>
      {" "}
      <span>{text}</span>
    </label>
  )
}
