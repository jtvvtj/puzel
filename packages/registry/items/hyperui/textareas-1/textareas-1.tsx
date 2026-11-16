export interface Textareas1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Textareas1({ text = "Notes", className }: Textareas1Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <label htmlFor="Notes">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{text}</span>
        {" "}
        <textarea
          id="Notes"
          className="mt-0.5 w-full resize-none rounded border-gray-300 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          rows={4}
        />
      </label>
    </div>
  )
}
