export interface Snackbar1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Snackbar1({ text = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Delectus?", className }: Snackbar1Props) {
  return (
    <div className={className ? "flex items-center justify-between p-6 border-l-8 sm:py-8 border-violet-600 dark:border-violet-400 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex items-center justify-between p-6 border-l-8 sm:py-8 border-violet-600 dark:border-violet-400 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <span className="">{text}</span>
    </div>
  )
}
