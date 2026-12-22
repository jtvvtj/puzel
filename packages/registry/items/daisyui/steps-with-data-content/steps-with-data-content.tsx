export interface StepsWithDataContentProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StepsWithDataContent({ text = "Step 1", className }: StepsWithDataContentProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="steps">
        <li data-content="?" className="step step-neutral">{text}</li>
        <li data-content="!" className="step step-neutral">Step 2</li>
        <li data-content="✓" className="step step-neutral">Step 3</li>
        <li data-content="✕" className="step step-neutral">Step 4</li>
        <li data-content="★" className="step step-neutral">Step 5</li>
        <li data-content="" className="step step-neutral">Step 6</li>
        <li data-content="●" className="step step-neutral">Step 7</li>
      </ul>
    </div>
  )
}
