export interface ButtonAmitDasitGentleGecko87Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAmitDasitGentleGecko87({ text = "Learn More", className }: ButtonAmitDasitGentleGecko87Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-amit-dasit-gentle-gecko-87 " + className : "puzel-uiverse-button-amit-dasit-gentle-gecko-87"}
      style={{ display: "contents" }}
    >
      <div className="box"><div className="arrow right" /><div className="text">{text}</div></div>
    </div>
  )
}
