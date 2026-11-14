export interface TextColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextColor({ text = "This text is in the purple color.", className }: TextColorProps) {
  return (
    <div className={className ? "space-y-2 " + className : "space-y-2"}>
      <p className="text-blue-600">This text is in the blue color.</p>
      <p className="text-green-500">This text is in the green color.</p>
      <p className="text-red-600">This text is in the red color.</p>
      <p className="text-purple-600">{text}</p>
      <p className="text-teal-600">This text is in the teal color.</p>
    </div>
  )
}
