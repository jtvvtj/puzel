export interface TextItalicProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextItalic({ text = "The crypto", className }: TextItalicProps) {
  return (
    <p className={className ? "text-lg font-medium text-gray-900 dark:text-white " + className : "text-lg font-medium text-gray-900 dark:text-white"}>
      {text}
      {" "}
      <span className="italic">identity</span>
      {" "}primitive.
    </p>
  )
}
