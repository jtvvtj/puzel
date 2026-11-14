export interface TextUppercaseProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextUppercase({ text = "The crypto", className }: TextUppercaseProps) {
  return (
    <p className={className ? "text-lg font-medium text-gray-900 dark:text-white " + className : "text-lg font-medium text-gray-900 dark:text-white"}>
      {text}
      {" "}
      <span className="uppercase">identity</span>
      {" "}primitive.
    </p>
  )
}
