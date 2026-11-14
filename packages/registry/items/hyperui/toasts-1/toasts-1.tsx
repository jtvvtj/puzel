export interface Toasts1Props {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Toasts1({ description = "Lorem ipsum dolor sit amet consectetur, adipisicing elit. Ducimus, dignissimos.", className }: Toasts1Props) {
  return (
    <div className={className ? "max-w-md w-full " + className : "max-w-md w-full"}>
      <div
        role="alert"
        className="rounded-md border border-green-500 bg-green-50 p-4 shadow-sm dark:border-green-400 dark:bg-green-800"
      >
        <div className="flex items-start gap-4">
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="-mt-0.5 size-6 text-green-700 dark:text-green-200"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div className="flex-1">
            <strong className="block leading-tight font-medium text-green-800 dark:text-green-100">
              Success
            </strong>
            <p className="mt-0.5 text-sm text-green-700 dark:text-green-200">{description}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
