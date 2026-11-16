export interface Input1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Input1({ text = "Website", className }: Input1Props) {
  return (
    <fieldset className={className ? "w-full space-y-1 text-gray-800 dark:text-gray-100 " + className : "w-full space-y-1 text-gray-800 dark:text-gray-100"}>
      <label htmlFor="url" className="block text-sm font-medium">{text}</label>
      <div className="flex">
        <span className="flex items-center px-3 pointer-events-none sm:text-sm rounded-l-md bg-gray-300 dark:bg-gray-700">
          https://
        </span>
        {" "}
        <input
          type="text"
          name="url"
          id="url"
          className="flex flex-1 border sm:text-sm rounded-r-md focus:ring-inset border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 focus:ring-violet-600 dark:focus:ring-violet-400"
          placeholder="www.mambaui.com"
        />
      </div>
    </fieldset>
  )
}
