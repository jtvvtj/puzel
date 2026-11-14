export interface Loaders7Props {
  /** Clase CSS */
  className?: string
}

export function Loaders7({ className }: Loaders7Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="flex gap-2" role="status" aria-label="Loading">
        <span
          className="size-3 animate-bounce rounded-full bg-indigo-600 dark:bg-indigo-300"
          aria-hidden="true"
        />
        {" "}
        <span
          className="size-3 animate-bounce rounded-full bg-indigo-600 [animation-delay:0.2s] dark:bg-indigo-300"
          aria-hidden="true"
        />
        {" "}
        <span
          className="size-3 animate-bounce rounded-full bg-indigo-600 [animation-delay:0.4s] dark:bg-indigo-300"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
