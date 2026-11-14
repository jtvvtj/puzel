export interface ParagraphLink2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphLink2({ text = "Link issues across Jira", className }: ParagraphLink2Props) {
  return (
    <p className={className ? "mb-3 text-gray-500 dark:text-gray-400 " + className : "mb-3 text-gray-500 dark:text-gray-400"}>
      Track work across the enterprise through an open, collaborative platform.{" "}
      <a
        href="#"
        className="font-medium text-blue-600 underline dark:text-blue-500 dark:hover:text-blue-600 hover:text-blue-700 hover:no-underline"
      >
        {text}
      </a>
      {" "}and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.
    </p>
  )
}
