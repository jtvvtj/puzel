export interface DefaultProgressProps {
  /** Clase CSS */
  className?: string
}

export function DefaultProgress({ className }: DefaultProgressProps) {
  return (
    <div className={className ? "w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 " + className : "w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700"}>
      <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: "45%" }} />
    </div>
  )
}
