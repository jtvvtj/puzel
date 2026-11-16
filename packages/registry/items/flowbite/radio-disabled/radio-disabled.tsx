export interface RadioDisabledProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioDisabled({ text = "Disabled checked", className }: RadioDisabledProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <div className="flex items-center mb-4">
        <input
          disabled
          id="disabled-radio-1"
          type="radio"
          value=""
          name="disabled-radio"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="disabled-radio-1"
          className="ms-2 text-sm font-medium text-gray-400 dark:text-gray-500"
        >
          Disabled radio
        </label>
      </div>
      <div className="flex items-center">
        <input
          disabled
          defaultChecked
          id="disabled-radio-2"
          type="radio"
          value=""
          name="disabled-radio"
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
        />
        {" "}
        <label
          htmlFor="disabled-radio-2"
          className="ms-2 text-sm font-medium text-gray-400 dark:text-gray-500"
        >
          {text}
        </label>
      </div>
    </div>
  )
}
