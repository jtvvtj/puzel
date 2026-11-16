export interface Loading1Props {
  /** Clase CSS */
  className?: string
}

export function Loading1({ className }: Loading1Props) {
  return <div className={className ? "w-16 h-16 border-4 border-dashed rounded-full animate-spin border-violet-600 dark:border-violet-400 " + className : "w-16 h-16 border-4 border-dashed rounded-full animate-spin border-violet-600 dark:border-violet-400"} />
}
