export interface ButtonNa3ar17SweetHorse64Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNa3ar17SweetHorse64({ text = "Hover me", className }: ButtonNa3ar17SweetHorse64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-na3ar-17-sweet-horse-64 " + className : "puzel-uiverse-button-na3ar-17-sweet-horse-64"}
      style={{ display: "contents" }}
    >
      <div className="container"><button className="button">{text}</button></div>
    </div>
  )
}
