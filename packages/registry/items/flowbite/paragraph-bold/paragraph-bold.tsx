export interface ParagraphBoldProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphBold({ text = "and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphBoldProps) {
  return (
    <p className={className ? "mb-3 text-gray-500 dark:text-gray-400 " + className : "mb-3 text-gray-500 dark:text-gray-400"}>
      Track work across the enterprise through an open, collaborative platform.{" "}
      <strong className="font-semibold text-gray-900 dark:text-white">Link issues across Jira</strong>
      {" "}
      {text}
    </p>
  )
}
