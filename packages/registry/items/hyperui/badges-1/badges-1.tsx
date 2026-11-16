export interface Badges1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Badges1({ text = "Live", className }: Badges1Props) {
  return (
    <div className={className ? "flex flex-wrap justify-center gap-4 w-full " + className : "flex flex-wrap justify-center gap-4 w-full"}>
      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-sm whitespace-nowrap text-purple-700 dark:bg-purple-700 dark:text-purple-100">
        {text}
      </span>
      {" "}
      <span className="rounded-full border border-purple-500 px-2.5 py-0.5 text-sm whitespace-nowrap text-purple-700 dark:text-purple-100">
        Live
      </span>
    </div>
  )
}
