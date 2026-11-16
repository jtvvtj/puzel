export interface SelectUnderlineProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SelectUnderline({ text = "Underline select", className }: SelectUnderlineProps) {
  return (
    <form className={className ? "max-w-sm mx-auto " + className : "max-w-sm mx-auto"}>
      <label htmlFor="underline_select" className="sr-only">{text}</label>
      {" "}
      <select
        id="underline_select"
        className="block py-2.5 px-0 w-full text-sm text-gray-500 bg-transparent border-0 border-b-2 border-gray-200 appearance-none dark:text-gray-400 dark:border-gray-700 focus:outline-none focus:ring-0 focus:border-gray-200 peer"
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
