export interface StepsResponsiveVerticalOnSmallScreenProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsResponsiveVerticalOnSmallScreen({ text = "Receive Product", className }: StepsResponsiveVerticalOnSmallScreenProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps steps-vertical lg:steps-horizontal">
        <li className="step step-primary">Register</li>
        <li className="step step-primary">Choose plan</li>
        <li className="step">Purchase</li>
        <li className="step">{text}</li>
      </ul>
    </div>
  )
}
