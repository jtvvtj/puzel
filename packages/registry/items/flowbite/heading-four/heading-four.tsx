export interface HeadingFourProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingFour({ text = "Heading 4", className }: HeadingFourProps) {
  return (
    <h4 className={className ? "text-2xl font-bold dark:text-white " + className : "text-2xl font-bold dark:text-white"}>
      {text}
    </h4>
  )
}
