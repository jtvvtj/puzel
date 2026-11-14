export interface NeoInputs3Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function NeoInputs3({ buttonText = "Search", className }: NeoInputs3Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="Search">
        <span className="sr-only">{buttonText}</span>
        <div className="flex border-2 border-black shadow-[4px_4px_0_0] shadow-black focus-within:ring-2 focus-within:ring-yellow-300 dark:border-white dark:shadow-white dark:focus-within:ring-yellow-600">
          <input
            type="search"
            id="Search"
            className="w-full border-none bg-white text-black focus:ring-0 sm:text-sm dark:bg-gray-900 dark:text-white"
          />
          {" "}
          <button
            type="submit"
            className="bg-yellow-300 px-4 py-2 text-xs/none font-bold tracking-wide uppercase hover:bg-yellow-400 focus:bg-yellow-400 focus:outline-hidden dark:bg-yellow-600 dark:hover:bg-yellow-500 dark:focus:bg-yellow-500"
          >
            Search
          </button>
        </div>
      </label>
    </div>
  )
}
