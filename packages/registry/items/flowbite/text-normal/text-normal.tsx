export interface TextNormalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextNormal({ text = "The crypto identity primitive.", className }: TextNormalProps) {
  return (
    <p className={className ? "text-lg font-medium text-gray-900 dark:text-white " + className : "text-lg font-medium text-gray-900 dark:text-white"}>
      {text}
    </p>
  )
}
