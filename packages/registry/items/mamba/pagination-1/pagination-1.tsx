export interface Pagination1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Pagination1({ text = "1", className }: Pagination1Props) {
  return (
    <div className={className ? "flex justify-center space-x-1 text-gray-800 dark:text-gray-100 " + className : "flex justify-center space-x-1 text-gray-800 dark:text-gray-100"}>
      <button
        title="previous"
        type="button"
        className="inline-flex items-center justify-center w-8 h-8 py-0 border rounded-md shadow-md bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800"
      >
        <svg
          className="w-4"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      {" "}
      <button
        type="button"
        title="Page 1"
        className="inline-flex items-center justify-center w-8 h-8 text-sm font-semibold border rounded-sm shadow-md bg-gray-50 dark:bg-gray-900 text-violet-600 dark:text-violet-400 border-violet-600 dark:border-violet-400"
      >
        {text}
      </button>
      {" "}
      <button
        type="button"
        title="Page 2"
        className="inline-flex items-center justify-center w-8 h-8 text-sm border rounded-sm shadow-md bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800"
      >
        2
      </button>
      {" "}
      <button
        type="button"
        title="Page 3"
        className="inline-flex items-center justify-center w-8 h-8 text-sm border rounded-sm shadow-md bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800"
      >
        3
      </button>
      {" "}
      <button
        type="button"
        title="Page 4"
        className="inline-flex items-center justify-center w-8 h-8 text-sm border rounded-sm shadow-md bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800"
      >
        4
      </button>
      {" "}
      <button
        title="next"
        type="button"
        className="inline-flex items-center justify-center w-8 h-8 py-0 border rounded-md shadow-md bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-gray-800"
      >
        <svg
          className="w-4"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </div>
  )
}
