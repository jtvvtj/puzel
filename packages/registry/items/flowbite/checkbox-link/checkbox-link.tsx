export interface CheckboxLinkProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxLink({ text = "terms and conditions", className }: CheckboxLinkProps) {
  return (
    <div className={className ? "flex items-center " + className : "flex items-center"}>
      <input
        id="link-checkbox"
        type="checkbox"
        value=""
        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
      />
      {" "}
      <label
        htmlFor="link-checkbox"
        className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
      >
        I agree with the{" "}
        <a href="#" className="text-blue-600 dark:text-blue-500 hover:underline">{text}</a>
        .
      </label>
    </div>
  )
}
