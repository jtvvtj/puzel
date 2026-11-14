export interface Input2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Input2({ text = "Total price", className }: Input2Props) {
  return (
    <fieldset className={className ? "w-full space-y-1 text-gray-800 dark:text-gray-100 " + className : "w-full space-y-1 text-gray-800 dark:text-gray-100"}>
      <label htmlFor="price" className="block text-sm font-medium">{text}</label>
      <div className="flex">
        <input
          type="text"
          name="price"
          id="price"
          className="flex flex-1 text-right border sm:text-sm rounded-l-md focus:ring-inset border-gray-300 dark:border-gray-700 text-gray-800 dark:text-gray-100 bg-gray-100 dark:bg-gray-800 focus:ring-violet-600 dark:focus:ring-violet-400"
          placeholder="99 999,99"
        />
        {" "}
        <span className="flex items-center px-3 pointer-events-none sm:text-sm rounded-r-md bg-gray-300 dark:bg-gray-700">
          €
        </span>
      </div>
    </fieldset>
  )
}
