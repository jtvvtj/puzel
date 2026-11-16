export interface FileUploadSizesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileUploadSizes({ text = "Small file input", className }: FileUploadSizesProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="small_size"
      >
        {text}
      </label>
      {" "}
      <input
        className="block w-full mb-5 text-xs text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400"
        id="small_size"
        type="file"
      />
      {" "}
      <label
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="default_size"
      >
        Default size
      </label>
      {" "}
      <input
        className="block w-full mb-5 text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400"
        id="default_size"
        type="file"
      />
      {" "}
      <label
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="large_size"
      >
        Large file input
      </label>
      {" "}
      <input
        className="block w-full text-lg text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400"
        id="large_size"
        type="file"
      />
    </div>
  )
}
