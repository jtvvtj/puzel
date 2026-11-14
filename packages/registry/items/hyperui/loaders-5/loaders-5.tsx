export interface Loaders5Props {
  /** Clase CSS */
  className?: string
}

export function Loaders5({ className }: Loaders5Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="flex gap-2" role="status" aria-label="Loading">
        <span
          className="size-3 animate-pulse rounded-full bg-indigo-600 dark:bg-indigo-300"
          aria-hidden="true"
        />
        {" "}
        <span
          className="size-3 animate-pulse rounded-full bg-indigo-600 [animation-delay:0.2s] dark:bg-indigo-300"
          aria-hidden="true"
        />
        {" "}
        <span
          className="size-3 animate-pulse rounded-full bg-indigo-600 [animation-delay:0.4s] dark:bg-indigo-300"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
