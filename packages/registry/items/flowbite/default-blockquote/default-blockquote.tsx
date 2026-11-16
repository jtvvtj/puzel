export interface DefaultBlockquoteProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultBlockquote({ text = "\"Flowbite is just awesome. It contains tons of predesigned components and pages starting from login screen to complex dashboard. Perfect choice for your next SaaS application.\"", className }: DefaultBlockquoteProps) {
  return (
    <blockquote className={className ? "text-xl italic font-semibold text-gray-900 dark:text-white " + className : "text-xl italic font-semibold text-gray-900 dark:text-white"}>
      <p>{text}</p>
    </blockquote>
  )
}
