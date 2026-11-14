export interface LegendIndicatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LegendIndicator({ text = "Customers", className }: LegendIndicatorProps) {
  return (
    <div className={className ? "flex items-center justify-center " + className : "flex items-center justify-center"}>
      <span className="flex items-center text-sm font-medium text-gray-900 dark:text-white me-3">
        <span className="flex w-2.5 h-2.5 bg-blue-600 rounded-full me-1.5 shrink-0" />
        Visitors
      </span>
      {" "}
      <span className="flex items-center text-sm font-medium text-gray-900 dark:text-white me-3">
        <span className="flex w-2.5 h-2.5 bg-purple-500 rounded-full me-1.5 shrink-0" />
        Sessions
      </span>
      {" "}
      <span className="flex items-center text-sm font-medium text-gray-900 dark:text-white me-3">
        <span className="flex w-2.5 h-2.5 bg-indigo-500 rounded-full me-1.5 shrink-0" />
        {text}
      </span>
      {" "}
      <span className="flex items-center text-sm font-medium text-gray-900 dark:text-white me-3">
        <span className="flex w-2.5 h-2.5 bg-teal-500 rounded-full me-1.5 shrink-0" />
        Revenue
      </span>
    </div>
  )
}
