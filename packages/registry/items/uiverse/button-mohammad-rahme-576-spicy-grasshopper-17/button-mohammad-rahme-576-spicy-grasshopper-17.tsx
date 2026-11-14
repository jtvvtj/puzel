export interface ButtonMohammadRahme576SpicyGrasshopper17Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMohammadRahme576SpicyGrasshopper17({ text = "Join Today ➞", className }: ButtonMohammadRahme576SpicyGrasshopper17Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-mohammad-rahme-576-spicy-grasshopper-17 " + className : "tgh-uiverse-button-mohammad-rahme-576-spicy-grasshopper-17"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
