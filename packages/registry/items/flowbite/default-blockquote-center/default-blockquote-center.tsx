export interface DefaultBlockquoteCenterProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultBlockquoteCenter({ text = "\"Flowbite is just awesome. It contains tons of predesigned components and pages starting from login screen to complex dashboard. Perfect choice for your next SaaS application.\"", className }: DefaultBlockquoteCenterProps) {
  return (
    <blockquote className={className ? "text-xl italic font-semibold text-center text-gray-900 dark:text-white " + className : "text-xl italic font-semibold text-center text-gray-900 dark:text-white"}>
      <p>{text}</p>
    </blockquote>
  )
}
