export interface Button5Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Button5({ buttonText = "EN", className }: Button5Props) {
  return (
    <div className={className ? "flex divide-x-2 rounded-sm text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700 " + className : "flex divide-x-2 rounded-sm text-gray-800 dark:text-gray-100 divide-gray-300 dark:divide-gray-700"}>
      <button className="px-3 py-1" type="button">{buttonText}</button>
      {" "}
      <button className="px-3 py-1" type="button">DE</button>
      {" "}
      <button className="px-3 py-1" type="button">FR</button>
    </div>
  )
}
