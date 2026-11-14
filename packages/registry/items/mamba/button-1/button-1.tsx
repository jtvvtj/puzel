export interface Button1Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Button1({ buttonText = "Basic", className }: Button1Props) {
  return (
    <button
      className={className ? "px-8 py-3 font-semibold rounded-sm bg-gray-800 dark:bg-gray-100 text-gray-100 dark:text-gray-800 " + className : "px-8 py-3 font-semibold rounded-sm bg-gray-800 dark:bg-gray-100 text-gray-100 dark:text-gray-800"}
      type="button"
    >
      {buttonText}
    </button>
  )
}
