export interface CheckboxBorderedProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxBordered({ text = "Default radio", className }: CheckboxBorderedProps) {
  return (
    <div className={className ? "grid gap-6 md:grid-cols-2 " + className : "grid gap-6 md:grid-cols-2"}>
      <div className="flex items-center ps-4 border border-gray-200 rounded-sm dark:border-gray-700">
        <input
          id="bordered-checkbox-1"
          type="checkbox"
          value=""
          name="bordered-checkbox"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="bordered-checkbox-1"
          className="w-full py-4 ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
        >
          {text}
        </label>
      </div>
      <div className="flex items-center ps-4 border border-gray-200 rounded-sm dark:border-gray-700">
        <input
          defaultChecked
          id="bordered-checkbox-2"
          type="checkbox"
          value=""
          name="bordered-checkbox"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="bordered-checkbox-2"
          className="w-full py-4 ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
        >
          Checked state
        </label>
      </div>
    </div>
  )
}
