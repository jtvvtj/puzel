export interface Steps2Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Steps2({ title = "Steps", className }: Steps2Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <div>
        <h2 className="sr-only">{title}</h2>
        <div>
          <p className="text-xs font-medium text-gray-600 dark:text-gray-300">2/3 - Address</p>
          <div className="mt-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div className="h-2 w-2/3 rounded-full bg-blue-500" />
          </div>
        </div>
      </div>
    </div>
  )
}
