export interface ParagraphFirstLetterProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphFirstLetter({ text = "Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: ParagraphFirstLetterProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <p className="mb-3 text-gray-500 dark:text-gray-400 first-line:uppercase first-line:tracking-widest first-letter:text-7xl first-letter:font-bold first-letter:text-gray-900 dark:first-letter:text-gray-100 first-letter:me-3 first-letter:float-start">
        {text}
      </p>
      <p className="text-gray-500 dark:text-gray-400">
        Deliver great service experiences fast - without the complexity of traditional ITSM solutions.Accelerate critical development work, eliminate toil, and deploy changes with ease, with a complete audit trail for every change.
      </p>
    </div>
  )
}
