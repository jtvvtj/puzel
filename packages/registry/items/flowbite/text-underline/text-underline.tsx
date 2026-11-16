export interface TextUnderlineProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextUnderline({ text = "tools, so your IT support and operations teams have richer contextual information to rapidly respond to", className }: TextUnderlineProps) {
  return (
    <p className={className ? "text-gray-500 dark:text-gray-400 " + className : "text-gray-500 dark:text-gray-400"}>
      Track work across the enterprise through an open, collaborative platform.{" "}
      <a
        href="#"
        className="font-semibold text-gray-900 underline dark:text-white decoration-indigo-500"
      >
        Link issues across Jira
      </a>
      {" "}and ingest data from other{" "}
      <a
        href="#"
        className="font-semibold text-gray-900 underline dark:text-white decoration-blue-500"
      >
        software development
      </a>
      <a>{text}</a>
      <a
        href="#"
        className="font-semibold text-gray-900 underline dark:text-white decoration-green-500"
      >
        requests
      </a>
      ,{" "}
      <a href="#" className="font-semibold text-gray-900 underline dark:text-white decoration-red-500">
        incidents
      </a>
      , and{" "}
      <a href="#" className="font-semibold text-gray-900 underline dark:text-white decoration-sky-500">
        changes
      </a>
      .
    </p>
  )
}
