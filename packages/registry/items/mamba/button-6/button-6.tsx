export interface Button6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Button6({ text = "With banner", className }: Button6Props) {
  return (
    <button
      type="button"
      className={className ? "relative px-8 py-4 ml-4 overflow-hidden font-semibold rounded-sm bg-gray-800 dark:bg-gray-100 text-gray-50 dark:text-gray-900 " + className : "relative px-8 py-4 ml-4 overflow-hidden font-semibold rounded-sm bg-gray-800 dark:bg-gray-100 text-gray-50 dark:text-gray-900"}
    >
      {text}
      {" "}
      <span className="absolute top-0 right-0 px-5 py-1 text-xs tracking-wider text-center uppercase whitespace-nowrap origin-bottom-left transform rotate-45 -translate-y-full translate-x-1/3 bg-violet-600 dark:bg-violet-400">
        New
      </span>
    </button>
  )
}
