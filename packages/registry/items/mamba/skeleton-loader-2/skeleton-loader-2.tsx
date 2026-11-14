export interface SkeletonLoader2Props {
  /** Clase CSS */
  className?: string
}

export function SkeletonLoader2({ className }: SkeletonLoader2Props) {
  return (
    <div className={className ? "py-4 rounded-sm shadow-md w-60 sm:w-80 animate-pulse bg-gray-50 dark:bg-gray-900 " + className : "py-4 rounded-sm shadow-md w-60 sm:w-80 animate-pulse bg-gray-50 dark:bg-gray-900"}>
      <div className="flex p-4 space-x-4 sm:px-8">
        <div className="shrink-0 w-16 h-16 rounded-full bg-gray-300 dark:bg-gray-700" />
        <div className="flex-1 py-2 space-y-4">
          <div className="w-full h-3 rounded-sm bg-gray-300 dark:bg-gray-700" />
          <div className="w-5/6 h-3 rounded-sm bg-gray-300 dark:bg-gray-700" />
        </div>
      </div>
      <div className="p-4 space-y-4 sm:px-8">
        <div className="w-full h-4 rounded-sm bg-gray-300 dark:bg-gray-700" />
        <div className="w-full h-4 rounded-sm bg-gray-300 dark:bg-gray-700" />
        <div className="w-3/4 h-4 rounded-sm bg-gray-300 dark:bg-gray-700" />
      </div>
    </div>
  )
}
