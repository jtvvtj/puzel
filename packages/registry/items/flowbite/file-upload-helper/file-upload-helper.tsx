export interface FileUploadHelperProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileUploadHelper({ text = "Upload file", className }: FileUploadHelperProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="file_input"
      >
        {text}
      </label>
      {" "}
      <input
        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400"
        aria-describedby="file_input_help"
        id="file_input"
        type="file"
      />
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-300" id="file_input_help">
        SVG, PNG, JPG or GIF (MAX. 800x400px).
      </p>
    </div>
  )
}
