export interface HeadingTwoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingTwo({ text = "Heading 2", className }: HeadingTwoProps) {
  return (
    <h2 className={className ? "text-4xl font-bold dark:text-white " + className : "text-4xl font-bold dark:text-white"}>
      {text}
    </h2>
  )
}
