export interface CardZaninaYassineDangerousPug69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardZaninaYassineDangerousPug69({ text = "Load more", className }: CardZaninaYassineDangerousPug69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-zanina-yassine-dangerous-pug-69 " + className : "puzel-uiverse-card-zanina-yassine-dangerous-pug-69"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <span className="card_title">Loading users</span>
        <div className="loader" />
        <div className="card_content">
          <button className="load-more" name="load-more" type="button">{text}</button>
        </div>
      </div>
    </div>
  )
}
