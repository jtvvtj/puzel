export interface Button4Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Button4({ buttonText = "Caret", className }: Button4Props) {
  return (
    <div className={className ? "inline-flex items-center divide-x rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-100 dark:text-gray-800 divide-gray-300 dark:divide-gray-700 " + className : "inline-flex items-center divide-x rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-100 dark:text-gray-800 divide-gray-300 dark:divide-gray-700"}>
      <button className="px-8 py-3" type="button">{buttonText}</button>
      {" "}
      <button className="p-3" type="button" title="Toggle dropdown">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          className="w-5 h-5"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>
  )
}
