export interface BlockquoteParagraphProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BlockquoteParagraph({ text = "Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: BlockquoteParagraphProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <p className="mb-3 text-gray-500 dark:text-gray-400">{text}</p>
      <div className="grid grid-cols-1 md:gap-6 md:grid-cols-2">
        <p className="mb-3 text-gray-500 dark:text-gray-400">
          Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.
        </p>
        <blockquote className="mb-3">
          <p className="text-xl italic font-semibold text-gray-900 dark:text-white">
            " Flowbite is just awesome. It contains tons of predesigned components and pages starting from login screen to complex dashboard. Perfect choice for your next SaaS application. "
          </p>
        </blockquote>
      </div>
      <p className="mb-3 text-gray-500 dark:text-gray-400">
        Deliver great service experiences fast - without the complexity of traditional ITSM solutions.Accelerate critical development work, eliminate toil, and deploy changes with ease, with a complete audit trail for every change.
      </p>
    </div>
  )
}
