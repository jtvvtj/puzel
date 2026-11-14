export interface Loading2Props {
  /** Clase CSS */
  className?: string
}

export function Loading2({ className }: Loading2Props) {
  return (
    <div className={className ? "flex items-center justify-center space-x-2 " + className : "flex items-center justify-center space-x-2"}>
      <div className="w-4 h-4 rounded-full animate-pulse bg-violet-600 dark:bg-violet-400" />
      <div className="w-4 h-4 rounded-full animate-pulse bg-violet-600 dark:bg-violet-400" />
      <div className="w-4 h-4 rounded-full animate-pulse bg-violet-600 dark:bg-violet-400" />
    </div>
  )
}
