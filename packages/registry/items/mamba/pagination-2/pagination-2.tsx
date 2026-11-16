export interface Pagination2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Pagination2({ text = "Page 2 of 4", className }: Pagination2Props) {
  return (
    <div className={className ? "items-center space-y-2 text-xs sm:space-y-0 sm:space-x-3 sm:flex " + className : "items-center space-y-2 text-xs sm:space-y-0 sm:space-x-3 sm:flex"}>
      <span className="block">{text}</span>
      <div className="space-x-1">
        <button
          title="previous"
          type="button"
          className="inline-flex items-center justify-center w-8 h-8 py-0 border rounded-md shadow-sm border-gray-200 dark:border-gray-700"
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
          title="next"
          type="button"
          className="inline-flex items-center justify-center w-8 h-8 py-0 border rounded-md shadow-sm border-gray-200 dark:border-gray-700"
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
    </div>
  )
}
