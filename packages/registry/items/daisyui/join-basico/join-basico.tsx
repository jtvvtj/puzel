export interface JoinBasicoProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function JoinBasico({ buttonText = "Button", className }: JoinBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <button className="btn join-item">{buttonText}</button>
        {" "}
        <button className="btn join-item">Button</button>
        {" "}
        <button className="btn join-item">Button</button>
      </div>
    </div>
  )
}
