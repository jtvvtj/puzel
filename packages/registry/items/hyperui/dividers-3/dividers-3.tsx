export interface Dividers3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Dividers3({ text = "Title goes here", className }: Dividers3Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <span className="flex items-center">
        <span className="shrink-0 pe-4 text-gray-900 dark:text-white">{text}</span>
        {" "}
        <span className="h-px flex-1 bg-gray-300 dark:bg-gray-600" />
      </span>
    </div>
  )
}
