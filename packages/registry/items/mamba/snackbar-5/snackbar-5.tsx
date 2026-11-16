export interface Snackbar5Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Snackbar5({ buttonText = "Dismiss", className }: Snackbar5Props) {
  return (
    <div className={className ? "flex shadow-md gap-6 rounded-lg overflow-hidden divide-x max-w-2xl bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700 " + className : "flex shadow-md gap-6 rounded-lg overflow-hidden divide-x max-w-2xl bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700"}>
      <div className="flex flex-1 flex-col p-4 border-l-8 border-violet-600 dark:border-violet-400">
        <span className="text-2xl">Success</span>
        {" "}
        <span className="text-xs text-gray-600 dark:text-gray-400">
          Vitae nulla eligendi dignissimos culpa doloribus.
        </span>
      </div>
      <button className="px-4 flex items-center text-xs uppercase tracking-wide text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-700">
        {buttonText}
      </button>
    </div>
  )
}
