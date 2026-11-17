export interface LinkBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkBasico({ text = "Click me", className }: LinkBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <a className="link">{text}</a>
    </div>
  )
}
