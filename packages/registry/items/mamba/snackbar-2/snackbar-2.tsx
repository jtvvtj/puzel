export interface Snackbar2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Snackbar2({ text = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Delectus?", className }: Snackbar2Props) {
  return (
    <div className={className ? "flex items-center p-6 space-x-4 rounded-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex items-center p-6 space-x-4 rounded-md bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <div className="flex items-center self-stretch justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="w-10 h-10"
        >
          <path
            fillRule="evenodd"
            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <span className="">{text}</span>
    </div>
  )
}
