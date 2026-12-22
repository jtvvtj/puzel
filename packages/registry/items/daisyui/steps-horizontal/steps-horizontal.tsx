export interface StepsHorizontalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsHorizontal({ text = "Receive Product", className }: StepsHorizontalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps">
        <li className="step step-primary">Register</li>
        <li className="step step-primary">Choose plan</li>
        <li className="step">Purchase</li>
        <li className="step">{text}</li>
      </ul>
    </div>
  )
}
