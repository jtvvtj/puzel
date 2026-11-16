export interface ParagraphRightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphRight({ text = "Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphRightProps) {
  return (
    <p className={className ? "mb-3 text-right rtl:text-left text-gray-500 dark:text-gray-400 " + className : "mb-3 text-right rtl:text-left text-gray-500 dark:text-gray-400"}>
      {text}
    </p>
  )
}
