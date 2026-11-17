export interface ButtonBasicoProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ButtonBasico({ buttonText = "Default", className }: ButtonBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <button className="btn">{buttonText}</button>
    </div>
  )
}
