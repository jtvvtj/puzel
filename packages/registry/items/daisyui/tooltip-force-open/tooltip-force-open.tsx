export interface TooltipForceOpenProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipForceOpen({ buttonText = "Force open", className }: TooltipForceOpenProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip tooltip-open" data-tip="hello">
        <button className="btn">{buttonText}</button>
      </div>
    </div>
  )
}
