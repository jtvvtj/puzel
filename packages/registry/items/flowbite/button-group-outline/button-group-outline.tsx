export interface ButtonGroupOutlineProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonGroupOutline({ text = "Downloads", className }: ButtonGroupOutlineProps) {
  return (
    <div
      className={className ? "inline-flex rounded-md shadow-xs " + className : "inline-flex rounded-md shadow-xs"}
      role="group"
    >
      <button
        type="button"
        className="px-4 py-2 text-sm font-medium text-gray-900 bg-transparent border border-gray-900 rounded-s-lg hover:bg-gray-900 hover:text-white focus:z-10 focus:ring-2 focus:ring-gray-500 focus:bg-gray-900 focus:text-white dark:border-white dark:text-white dark:hover:text-white dark:hover:bg-gray-700 dark:focus:bg-gray-700"
      >
        Profile
      </button>
      {" "}
      <button
        type="button"
        className="px-4 py-2 text-sm font-medium text-gray-900 bg-transparent border-t border-b border-gray-900 hover:bg-gray-900 hover:text-white focus:z-10 focus:ring-2 focus:ring-gray-500 focus:bg-gray-900 focus:text-white dark:border-white dark:text-white dark:hover:text-white dark:hover:bg-gray-700 dark:focus:bg-gray-700"
      >
        Settings
      </button>
      {" "}
      <button
        type="button"
        className="px-4 py-2 text-sm font-medium text-gray-900 bg-transparent border border-gray-900 rounded-e-lg hover:bg-gray-900 hover:text-white focus:z-10 focus:ring-2 focus:ring-gray-500 focus:bg-gray-900 focus:text-white dark:border-white dark:text-white dark:hover:text-white dark:hover:bg-gray-700 dark:focus:bg-gray-700"
      >
        {text}
      </button>
    </div>
  )
}
