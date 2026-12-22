export interface StepsVerticalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsVertical({ text = "Receive Product", className }: StepsVerticalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps steps-vertical">
        <li className="step step-primary">Register</li>
        <li className="step step-primary">Choose plan</li>
        <li className="step">Purchase</li>
        <li className="step">{text}</li>
      </ul>
    </div>
  )
}
