export interface HeadingFiveProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingFive({ text = "Heading 5", className }: HeadingFiveProps) {
  return (
    <h5 className={className ? "text-xl font-bold dark:text-white " + className : "text-xl font-bold dark:text-white"}>
      {text}
    </h5>
  )
}
