export interface HeadingThreeProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingThree({ text = "Heading 3", className }: HeadingThreeProps) {
  return (
    <h3 className={className ? "text-3xl font-bold dark:text-white " + className : "text-3xl font-bold dark:text-white"}>
      {text}
    </h3>
  )
}
