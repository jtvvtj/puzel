export interface HrShapeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HrShape({ text = "Track work across the enterprise through an open, collaborative platform. Link issues across Jira and ingest data from other software development tools, so your IT support and operations teams have richer contextual information to rapidly respond to requests, incidents, and changes.", className }: HrShapeProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <p className="text-gray-500 dark:text-gray-400">{text}</p>
      <hr className="w-8 h-8 mx-auto my-8 bg-gray-200 border-0 rounded-sm md:my-12 dark:bg-gray-700" />
      <blockquote className="text-xl italic font-semibold text-center text-gray-900 dark:text-white">
        <p>
          "Flowbite is just awesome. It contains tons of predesigned components and pages starting from login screen to complex dashboard. Perfect choice for your next SaaS application."
        </p>
      </blockquote>
    </div>
  )
}
