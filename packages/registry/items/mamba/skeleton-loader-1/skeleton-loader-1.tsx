export interface SkeletonLoader1Props {
  /** Clase CSS */
  className?: string
}

export function SkeletonLoader1({ className }: SkeletonLoader1Props) {
  return (
    <div className={className ? "flex flex-col m-8 rounded-sm shadow-md w-60 sm:w-80 animate-pulse h-96 " + className : "flex flex-col m-8 rounded-sm shadow-md w-60 sm:w-80 animate-pulse h-96"}>
      <div className="h-48 rounded-t-sm bg-gray-300 dark:bg-gray-700" />
      <div className="flex-1 px-4 py-8 space-y-4 sm:p-8 bg-gray-50 dark:bg-gray-900">
        <div className="w-full h-6 rounded-sm bg-gray-300 dark:bg-gray-700" />
        <div className="w-full h-6 rounded-sm bg-gray-300 dark:bg-gray-700" />
        <div className="w-3/4 h-6 rounded-sm bg-gray-300 dark:bg-gray-700" />
      </div>
    </div>
  )
}
