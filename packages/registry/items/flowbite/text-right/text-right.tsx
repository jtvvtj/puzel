export interface TextRightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRight({ text = "Get started with an enterprise-level, professionally designed, fully responsive, and HTML semantic set of web pages, sections and over 400+ components crafted with the utility classes from Tailwind CSS and based on the Flowbite component library", className }: TextRightProps) {
  return (
    <p className={className ? "text-right rtl:text-left text-gray-500 dark:text-gray-400 " + className : "text-right rtl:text-left text-gray-500 dark:text-gray-400"}>
      {text}
    </p>
  )
}
