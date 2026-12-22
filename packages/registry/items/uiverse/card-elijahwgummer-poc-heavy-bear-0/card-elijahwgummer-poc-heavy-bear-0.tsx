export interface CardElijahwgummerPocHeavyBear0Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardElijahwgummerPocHeavyBear0({ text = "Click Me", className }: CardElijahwgummerPocHeavyBear0Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-elijahwgummer-poc-heavy-bear-0 " + className : "puzel-uiverse-card-elijahwgummer-poc-heavy-bear-0"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card-content">
          <div className="card-title">Cool Card</div>
          <p className="card-description">This is a cool card design.</p>
          <button className="card-button">{text}</button>
        </div>
      </div>
    </div>
  )
}
