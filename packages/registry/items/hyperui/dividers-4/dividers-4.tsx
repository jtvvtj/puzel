export interface Dividers4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Dividers4({ text = "Title goes here", className }: Dividers4Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <span className="flex items-center">
        <span className="shrink-0 pe-4 text-gray-900 dark:text-white">{text}</span>
        {" "}
        <span className="h-px flex-1 bg-linear-to-l from-transparent to-gray-300 dark:to-gray-600" />
      </span>
    </div>
  )
}
