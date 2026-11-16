export interface TextLineThroughProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextLineThrough({ text = "$109", className }: TextLineThroughProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <span className="text-lg font-medium text-gray-900 line-through dark:text-white">{text}</span>
      <span className="ms-3 text-lg font-medium text-gray-900 dark:text-white">$79</span>
    </div>
  )
}
