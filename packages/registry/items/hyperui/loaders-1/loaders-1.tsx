export interface Loaders1Props {
  /** Clase CSS */
  className?: string
}

export function Loaders1({ className }: Loaders1Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div role="status" aria-label="Loading">
        <svg
          className="mx-auto size-8 animate-spin text-indigo-600 dark:text-indigo-300"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      </div>
    </div>
  )
}
