export interface Pagination3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Pagination3({ text = "Previous", className }: Pagination3Props) {
  return (
    <nav
      className={className ? "inline-flex -space-x-px rounded-md shadow-xs bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "inline-flex -space-x-px rounded-md shadow-xs bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}
      aria-label="Pagination"
    >
      <button
        type="button"
        className="inline-flex items-center px-2 py-2 text-sm font-semibold border rounded-l-md border-gray-300 dark:border-gray-700"
      >
        <span className="sr-only">{text}</span>
        {" "}
        <svg
          className="w-5 h-5"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {" "}
      <button
        type="button"
        aria-current="page"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900 border-gray-300 dark:border-gray-700"
      >
        1
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        2
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        3
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        ...
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        7
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        8
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-4 py-2 text-sm font-semibold border border-gray-300 dark:border-gray-700"
      >
        9
      </button>
      {" "}
      <button
        type="button"
        className="inline-flex items-center px-2 py-2 text-sm font-semibold border rounded-r-md border-gray-300 dark:border-gray-700"
      >
        <span className="sr-only">Next</span>
        {" "}
        <svg
          className="w-5 h-5"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </nav>
  )
}
