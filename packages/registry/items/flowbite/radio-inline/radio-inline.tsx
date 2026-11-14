export interface RadioInlineProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioInline({ text = "Inline disabled", className }: RadioInlineProps) {
  return (
    <div className={className ? "flex " + className : "flex"}>
      <div className="flex items-center me-4">
        <input
          id="inline-radio"
          type="radio"
          value=""
          name="inline-radio-group"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="inline-radio"
          className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
        >
          Inline 1
        </label>
      </div>
      <div className="flex items-center me-4">
        <input
          id="inline-2-radio"
          type="radio"
          value=""
          name="inline-radio-group"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="inline-2-radio"
          className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
        >
          Inline 2
        </label>
      </div>
      <div className="flex items-center me-4">
        <input
          defaultChecked
          id="inline-checked-radio"
          type="radio"
          value=""
          name="inline-radio-group"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="inline-checked-radio"
          className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300"
        >
          Inline checked
        </label>
      </div>
      <div className="flex items-center">
        <input
          disabled
          id="inline-disabled-radio"
          type="radio"
          value=""
          name="inline-radio-group"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="inline-disabled-radio"
          className="ms-2 text-sm font-medium text-gray-400 dark:text-gray-500"
        >
          {text}
        </label>
      </div>
    </div>
  )
}
