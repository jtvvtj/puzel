export interface Steps4Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Steps4({ title = "Step 3: Fill in order details", className }: Steps4Props) {
  return (
    <div className={className ? "p-4 space-y-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-4 space-y-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <h3 className="text-base font-semibold">{title}</h3>
      <div className="flex max-w-xs space-x-3">
        <span className="w-12 h-2 rounded-xs bg-violet-600 dark:bg-violet-400" />
        {" "}
        <span className="w-12 h-2 rounded-xs bg-violet-600 dark:bg-violet-400" />
        {" "}
        <span className="w-12 h-2 rounded-xs bg-gray-800 dark:bg-gray-100" />
        {" "}
        <span className="w-12 h-2 rounded-xs bg-gray-400 dark:bg-gray-600" />
        {" "}
        <span className="w-12 h-2 rounded-xs bg-gray-400 dark:bg-gray-600" />
      </div>
    </div>
  )
}
