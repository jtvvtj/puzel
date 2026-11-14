export interface HeadingBadgeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingBadge({ text = "Flowbite", className }: HeadingBadgeProps) {
  return (
    <h1 className={className ? "flex items-center text-5xl font-extrabold dark:text-white " + className : "flex items-center text-5xl font-extrabold dark:text-white"}>
      {text}
      <span className="bg-blue-100 text-blue-800 text-2xl font-semibold me-2 px-2.5 py-0.5 rounded-sm dark:bg-blue-200 dark:text-blue-800 ms-2">
        PRO
      </span>
    </h1>
  )
}
