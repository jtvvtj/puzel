export interface ParagraphLeadingProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphLeading({ text = "Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphLeadingProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <p className="mb-3 text-lg text-gray-500 md:text-xl dark:text-gray-400">
        Deliver great service experiences fast - without the complexity of traditional ITSM solutions.Accelerate critical development work and deploy.
      </p>
      <p className="text-gray-500 dark:text-gray-400">{text}</p>
    </div>
  )
}
