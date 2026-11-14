export interface Snackbar4Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Snackbar4({ title = "Error", className }: Snackbar4Props) {
  return (
    <div className={className ? "flex items-center rounded-sm shadow-md overflow-hidden max-w-xl relative bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex items-center rounded-sm shadow-md overflow-hidden max-w-xl relative bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <div className="self-stretch flex items-center px-3 shrink-0 bg-gray-300 dark:bg-gray-700 text-violet-600 dark:text-violet-400">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-8 w-8"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <div className="p-4 flex-1">
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          The password is incorrect. Do you need to{" "}
          <a href="#" rel="referrer noopener" className="underline">recover your password?</a>
        </p>
      </div>
      <button className="absolute top-2 right-2">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4 p-2 rounded-sm cursor-pointer"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  )
}
