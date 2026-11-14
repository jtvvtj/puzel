export interface EmptyStates2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function EmptyStates2({ title = "No data to display", description = "Get started by creating your first item. It only takes a few seconds.", buttonText = "Import Data", className }: EmptyStates2Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="max-w-md text-center">
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          stroke="currentColor"
          className="mx-auto size-20 text-gray-400 dark:text-gray-500"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125"
          />
        </svg>
        <h2 className="mt-6 text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-4 text-pretty text-gray-700 dark:text-gray-200">{description}</p>
        <div className="mt-6 space-y-3">
          <button className="block w-full rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700">
            {buttonText}
          </button>
          {" "}
          <button className="block w-full rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:text-white dark:hover:bg-gray-800/50">
            Create New
          </button>
        </div>
        <p className="mt-6 text-sm text-gray-700 dark:text-gray-200">Supported formats: CSV, JSON</p>
      </div>
    </div>
  )
}
