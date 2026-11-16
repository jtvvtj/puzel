export interface ParagraphUnderlineProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphUnderline({ text = "and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphUnderlineProps) {
  return (
    <p className={className ? "mb-3 text-gray-500 dark:text-gray-400 " + className : "mb-3 text-gray-500 dark:text-gray-400"}>
      Track work across the enterprise through an open, collaborative platform.{" "}
      <u className="underline">Link issues across Jira</u>
      {" "}
      {text}
    </p>
  )
}
