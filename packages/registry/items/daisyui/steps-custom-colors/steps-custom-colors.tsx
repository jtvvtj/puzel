export interface StepsCustomColorsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsCustomColors({ text = "Shrink the moon", className }: StepsCustomColorsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps">
        <li className="step step-info">Fly to moon</li>
        <li className="step step-info">{text}</li>
        <li className="step step-info">Grab the moon</li>
        <li className="step step-error" data-content="?">Sit on toilet</li>
      </ul>
    </div>
  )
}
