export interface CardAbhusha08HappyCougar51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAbhusha08HappyCougar51({ text = "OPS TEAM", className }: CardAbhusha08HappyCougar51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-abhusha08-happy-cougar-51 " + className : "puzel-uiverse-card-abhusha08-happy-cougar-51"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <button className="red-btn">{text}</button>
        {" "}
        <button className="blue-btn">START-UP</button>
      </div>
    </div>
  )
}
