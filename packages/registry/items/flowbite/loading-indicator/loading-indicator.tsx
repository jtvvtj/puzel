export interface LoadingIndicatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoadingIndicator({ text = "loading...", className }: LoadingIndicatorProps) {
  return (
    <div className={className ? "flex items-center justify-center w-56 h-56 border border-gray-200 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700 " + className : "flex items-center justify-center w-56 h-56 border border-gray-200 rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700"}>
      <div className="px-3 py-1 text-xs font-medium leading-none text-center text-blue-800 bg-blue-200 rounded-full animate-pulse dark:bg-blue-900 dark:text-blue-200">
        {text}
      </div>
    </div>
  )
}
