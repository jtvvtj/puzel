export interface PaginationPrevNextProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PaginationPrevNext({ text = "Previous", className }: PaginationPrevNextProps) {
  return (
    <div className={className ? "flex flex-col space-y-4 items-center justify-center " + className : "flex flex-col space-y-4 items-center justify-center"}>
      <div className="flex">
        {/* Previous Button */}
        {" "}
        <a
          href="#"
          className="flex items-center justify-center px-3 h-8 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
        >
          {text}
        </a>
        {" "}
        {/* Next Button */}
        {" "}
        <a
          href="#"
          className="flex items-center justify-center px-3 h-8 ms-3 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
        >
          Next
        </a>
      </div>
      <div className="flex">
        {/* Previous Button */}
        {" "}
        <a
          href="#"
          className="flex items-center justify-center px-4 h-10 text-base font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
        >
          Previous
        </a>
        {" "}
        {/* Next Button */}
        {" "}
        <a
          href="#"
          className="flex items-center justify-center px-4 h-10 ms-3 text-base font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
        >
          Next
        </a>
      </div>
    </div>
  )
}
