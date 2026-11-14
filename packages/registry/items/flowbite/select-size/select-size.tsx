export interface SelectSizeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SelectSize({ text = "Select an option", className }: SelectSizeProps) {
  return (
    <form className={className ? "max-w-sm mx-auto " + className : "max-w-sm mx-auto"}>
      <label htmlFor="years" className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
        {text}
      </label>
      {" "}
      <select
        id="years"
        size={5}
        className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
      >
        <option>2016</option>
        <option>2017</option>
        <option>2018</option>
        <option>2019</option>
        <option>2020</option>
        <option>2021</option>
        <option>2022</option>
      </select>
    </form>
  )
}
