export interface BadgeLinksProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeLinks({ text = "Badge link", className }: BadgeLinksProps) {
  return (
    <div className={className ? "flex justify-center " + className : "flex justify-center"}>
      <a
        href="#"
        className="bg-blue-100 hover:bg-blue-200 text-blue-800 text-xs font-semibold me-2 px-2.5 py-0.5 rounded-sm dark:bg-gray-700 dark:text-blue-400 border border-blue-400 inline-flex items-center justify-center"
      >
        {text}
      </a>
      {" "}
      <a
        href="#"
        className="bg-blue-100 hover:bg-blue-200 text-blue-800 text-sm font-medium me-2 px-2.5 py-0.5 rounded-sm dark:bg-gray-700 dark:text-blue-400 border border-blue-400 inline-flex items-center justify-center"
      >
        Badge link
      </a>
    </div>
  )
}
