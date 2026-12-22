export interface StepsWithCustomContentInStepIconProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsWithCustomContentInStepIcon({ text = "Step 1", className }: StepsWithCustomContentInStepIconProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps">
        <li className="step step-neutral"><span className="step-icon">😕</span>{text}</li>
        <li className="step step-neutral"><span className="step-icon">😃</span>Step 2</li>
        <li className="step"><span className="step-icon">😍</span>Step 3</li>
      </ul>
    </div>
  )
}
