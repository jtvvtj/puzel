export interface IndicatorForButtonProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function IndicatorForButton({ buttonText = "inbox", className }: IndicatorForButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="indicator">
        <span className="indicator-item badge badge-secondary">12</span>
        {" "}
        <button className="btn">{buttonText}</button>
      </div>
    </div>
  )
}
