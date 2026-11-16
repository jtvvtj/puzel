export interface TooltipLeftProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipLeft({ buttonText = "Left start", className }: TooltipLeftProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip tooltip-open tooltip-left tooltip-start" data-tip="hello">
        <button className="btn">{buttonText}</button>
      </div>
      <div className="tooltip tooltip-open tooltip-left" data-tip="hello">
        <button className="btn">Left</button>
      </div>
      <div className="tooltip tooltip-open tooltip-left tooltip-end" data-tip="hello">
        <button className="btn">Left end</button>
      </div>
    </div>
  )
}
