export interface FileUploadMultipleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileUploadMultiple({ text = "Upload multiple files", className }: FileUploadMultipleProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="multiple_files"
      >
        {text}
      </label>
      {" "}
      <input
        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400"
        id="multiple_files"
        type="file"
        multiple
      />
    </div>
  )
}
