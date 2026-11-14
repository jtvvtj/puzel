export interface Loaders4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Loaders4({ text = "Loading...", className }: Loaders4Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="w-full max-w-sm" role="status">
        <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div className="h-full w-[80%] animate-pulse bg-indigo-600 dark:bg-indigo-300" />
        </div>
        <p className="mt-4 text-center font-medium text-gray-700 dark:text-gray-200">{text}</p>
      </div>
    </div>
  )
}
