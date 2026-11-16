export interface Button2Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Button2({ buttonText = "Border", className }: Button2Props) {
  return (
    <button
      className={className ? "px-8 py-3 font-semibold border rounded-sm border-gray-800 dark:border-gray-100 text-gray-800 dark:text-gray-100 " + className : "px-8 py-3 font-semibold border rounded-sm border-gray-800 dark:border-gray-100 text-gray-800 dark:text-gray-100"}
      type="button"
    >
      {buttonText}
    </button>
  )
}
