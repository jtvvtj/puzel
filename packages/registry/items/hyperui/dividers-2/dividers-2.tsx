export interface Dividers2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Dividers2({ text = "Title goes here", className }: Dividers2Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <span className="flex items-center">
        <span className="h-px flex-1 bg-linear-to-r from-transparent to-gray-300 dark:to-gray-600" />
        {" "}
        <span className="shrink-0 px-4 text-gray-900 dark:text-white">{text}</span>
        {" "}
        <span className="h-px flex-1 bg-linear-to-l from-transparent to-gray-300 dark:to-gray-600" />
      </span>
    </div>
  )
}
