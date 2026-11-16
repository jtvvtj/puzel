export interface Input3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Input3({ text = "Attachments", className }: Input3Props) {
  return (
    <fieldset className={className ? "w-full space-y-1 text-gray-800 dark:text-gray-100 " + className : "w-full space-y-1 text-gray-800 dark:text-gray-100"}>
      <label htmlFor="files" className="block text-sm font-medium">{text}</label>
      <div className="flex">
        <input
          type="file"
          name="files"
          id="files"
          className="px-8 py-12 border-2 border-dashed rounded-md border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800"
        />
      </div>
    </fieldset>
  )
}
