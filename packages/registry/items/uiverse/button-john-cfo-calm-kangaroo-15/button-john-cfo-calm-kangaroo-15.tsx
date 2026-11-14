export interface ButtonJohnCfoCalmKangaroo15Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJohnCfoCalmKangaroo15({ text = "Hover me", className }: ButtonJohnCfoCalmKangaroo15Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-john-cfo-calm-kangaroo-15 " + className : "tgh-uiverse-button-john-cfo-calm-kangaroo-15"}
      style={{ display: "contents" }}
    >
      <button className="BTN-style"><span className="BTN-text">{text}</span></button>
    </div>
  )
}
