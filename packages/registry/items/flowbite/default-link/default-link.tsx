export interface DefaultLinkProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DefaultLink({ text = "Read more", className }: DefaultLinkProps) {
  return (
    <a
      href="#"
      className={className ? "font-medium text-blue-600 dark:text-blue-500 hover:underline " + className : "font-medium text-blue-600 dark:text-blue-500 hover:underline"}
    >
      {text}
    </a>
  )
}
