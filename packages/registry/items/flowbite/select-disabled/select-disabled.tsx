export interface SelectDisabledProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SelectDisabled({ text = "Select an option", className }: SelectDisabledProps) {
  return (
    <form className={className ? "max-w-sm mx-auto " + className : "max-w-sm mx-auto"}>
      <label
        htmlFor="countries_disabled"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <select
        disabled
        id="countries_disabled"
        className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
        defaultValue="Choose a country"
      >
        <option>Choose a country</option>
        <option value="US">United States</option>
        <option value="CA">Canada</option>
        <option value="FR">France</option>
        <option value="DE">Germany</option>
      </select>
    </form>
  )
}
