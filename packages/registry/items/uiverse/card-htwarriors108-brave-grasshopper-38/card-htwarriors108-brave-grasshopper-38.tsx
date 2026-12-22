export interface CardHtwarriors108BraveGrasshopper38Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardHtwarriors108BraveGrasshopper38({ text = "Hold Me", className }: CardHtwarriors108BraveGrasshopper38Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-htwarriors108-brave-grasshopper-38 " + className : "puzel-uiverse-card-htwarriors108-brave-grasshopper-38"}
      style={{ display: "contents" }}
    >
      <div className="card">{text}</div>
    </div>
  )
}
