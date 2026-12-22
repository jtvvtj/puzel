export interface CardElektroraksSourOtter25Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardElektroraksSourOtter25({ text = "Custom card", className }: CardElektroraksSourOtter25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-elektroraks-sour-otter-25 " + className : "puzel-uiverse-card-elektroraks-sour-otter-25"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="box">
          <div className="content">
            <span className="card-title">CSS Clip-Path</span>
            <div className="text"><strong>ELEKTRO RAKS</strong><p>{text}</p></div>
          </div>
        </div>
      </div>
    </div>
  )
}
