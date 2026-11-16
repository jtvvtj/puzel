export interface HeadingOneProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingOne({ text = "Heading 1", className }: HeadingOneProps) {
  return (
    <h1 className={className ? "text-5xl font-extrabold dark:text-white " + className : "text-5xl font-extrabold dark:text-white"}>
      {text}
    </h1>
  )
}
