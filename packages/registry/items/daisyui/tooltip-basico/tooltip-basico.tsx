export interface TooltipBasicoProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipBasico({ buttonText = "Hover me", className }: TooltipBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip" data-tip="hello"><button className="btn">{buttonText}</button></div>
    </div>
  )
}
