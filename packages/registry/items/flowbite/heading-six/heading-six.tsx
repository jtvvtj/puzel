export interface HeadingSixProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function HeadingSix({ text = "Heading 6", className }: HeadingSixProps) {
  return (
    <h6 className={className ? "text-lg font-bold dark:text-white " + className : "text-lg font-bold dark:text-white"}>
      {text}
    </h6>
  )
}
