export interface TooltipBottomProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipBottom({ buttonText = "Bottom start", className }: TooltipBottomProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip tooltip-open tooltip-bottom tooltip-start" data-tip="hello">
        <button className="btn">{buttonText}</button>
      </div>
      <div className="tooltip tooltip-open tooltip-bottom" data-tip="hello">
        <button className="btn">Bottom</button>
      </div>
      <div className="tooltip tooltip-open tooltip-bottom tooltip-end" data-tip="hello">
        <button className="btn">Bottom end</button>
      </div>
    </div>
  )
}
