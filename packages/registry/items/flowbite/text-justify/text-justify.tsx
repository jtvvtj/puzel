export interface TextJustifyProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextJustify({ text = "Get started with an enterprise-level, professionally designed, fully responsive, and HTML semantic set of web pages, sections and over 400+ components crafted with the utility classes from Tailwind CSS and based on the Flowbite component library", className }: TextJustifyProps) {
  return (
    <p className={className ? "text-justify text-gray-500 dark:text-gray-400 " + className : "text-justify text-gray-500 dark:text-gray-400"}>
      {text}
    </p>
  )
}
