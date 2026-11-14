export interface Textareas3Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Textareas3({ buttonText = "Clear", className }: Textareas3Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <div>
        <label htmlFor="Notes">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Notes</span>
          {" "}
          <textarea
            id="Notes"
            className="mt-0.5 w-full resize-none rounded border-gray-300 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            rows={4}
          />
        </label>
        <div className="mt-1.5 flex items-center justify-end gap-2">
          <button
            type="button"
            className="rounded border border-transparent px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
          >
            {buttonText}
          </button>
          {" "}
          <button
            type="button"
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-900 shadow-sm transition-colors hover:bg-gray-100 dark:border-gray-600 dark:text-white dark:hover:bg-gray-700"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
