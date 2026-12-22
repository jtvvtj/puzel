export interface TooltipTopProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipTop({ buttonText = "Top start", className }: TooltipTopProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip tooltip-open tooltip-top tooltip-start" data-tip="hello">
        <button className="btn">{buttonText}</button>
      </div>
      <div className="tooltip tooltip-open tooltip-top" data-tip="hello">
        <button className="btn">Top</button>
      </div>
      <div className="tooltip tooltip-open tooltip-top tooltip-end" data-tip="hello">
        <button className="btn">Top end</button>
      </div>
    </div>
  )
}
