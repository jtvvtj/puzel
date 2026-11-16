export interface Checkboxes1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Checkboxes1({ text = "Checkboxes", className }: Checkboxes1Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <fieldset>
        <legend className="sr-only">{text}</legend>
        <div className="flex flex-col items-start gap-3">
          <label htmlFor="Option1" className="inline-flex items-center gap-3">
            <input
              type="checkbox"
              className="size-5 rounded border-gray-300 shadow-sm dark:border-gray-600 dark:bg-gray-900 dark:ring-offset-gray-900 dark:checked:bg-blue-600"
              id="Option1"
            />
            {" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">Option 1</span>
          </label>
          {" "}
          <label htmlFor="Option2" className="inline-flex items-center gap-3">
            <input
              type="checkbox"
              className="size-5 rounded border-gray-300 shadow-sm dark:border-gray-600 dark:bg-gray-900 dark:ring-offset-gray-900 dark:checked:bg-blue-600"
              id="Option2"
            />
            {" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">Option 2</span>
          </label>
          {" "}
          <label htmlFor="Option3" className="inline-flex items-center gap-3">
            <input
              type="checkbox"
              className="size-5 rounded border-gray-300 shadow-sm dark:border-gray-600 dark:bg-gray-900 dark:ring-offset-gray-900 dark:checked:bg-blue-600"
              id="Option3"
            />
            {" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">Option 3</span>
          </label>
        </div>
      </fieldset>
    </div>
  )
}
