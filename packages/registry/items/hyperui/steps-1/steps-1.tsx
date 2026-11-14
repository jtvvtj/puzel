export interface Steps1Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Steps1({ title = "Steps", className }: Steps1Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <div>
        <h2 className="sr-only">{title}</h2>
        <div>
          <div className="overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div className="h-2 w-1/2 rounded-full bg-blue-500" />
          </div>
          <ol className="mt-4 grid grid-cols-3 text-sm font-medium text-gray-600 dark:text-gray-300">
            <li className="flex items-center justify-start text-blue-500 sm:gap-1.5">
              <span className="sr-only sm:not-sr-only sm:inline">Details</span>
              {" "}
              <svg
                aria-hidden="true"
                className="size-6 sm:size-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
                />
              </svg>
            </li>
            <li className="flex items-center justify-center text-blue-500 sm:gap-1.5">
              <span className="sr-only sm:not-sr-only sm:inline">Address</span>
              {" "}
              <svg
                aria-hidden="true"
                className="size-6 sm:size-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </li>
            <li className="flex items-center justify-end sm:gap-1.5">
              <span className="sr-only sm:not-sr-only sm:inline">Payment</span>
              {" "}
              <svg
                aria-hidden="true"
                className="size-6 sm:size-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
