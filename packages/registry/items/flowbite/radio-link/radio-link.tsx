export interface RadioLinkProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioLink({ text = "link inside", className }: RadioLinkProps) {
  return (
    <div className={className ? "flex items-center " + className : "flex items-center"}>
      <input
        id="link-radio"
        type="radio"
        value=""
        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
      />
      {" "}
      <label
        htmlFor="link-radio"
        className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
      >
        Radio button with a{" "}
        <a href="#" className="text-blue-600 dark:text-blue-500 hover:underline">{text}</a>
        .
      </label>
    </div>
  )
}
