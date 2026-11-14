export interface DefaultNumberInputProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultNumberInput({ text = "Select a number:", className }: DefaultNumberInputProps) {
  return (
    <form className={className ? "max-w-sm mx-auto " + className : "max-w-sm mx-auto"}>
      <label
        htmlFor="number-input"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <input
        type="number"
        id="number-input"
        aria-describedby="helper-text-explanation"
        className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
        placeholder="90210"
        required
      />
    </form>
  )
}
