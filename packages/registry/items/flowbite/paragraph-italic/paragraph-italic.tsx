export interface ParagraphItalicProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphItalic({ text = "and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphItalicProps) {
  return (
    <p className={className ? "mb-3 text-gray-500 dark:text-gray-400 " + className : "mb-3 text-gray-500 dark:text-gray-400"}>
      Track work across the enterprise through an open, collaborative platform.{" "}
      <em className="font-italic">Link issues across Jira</em>
      {" "}
      {text}
    </p>
  )
}
