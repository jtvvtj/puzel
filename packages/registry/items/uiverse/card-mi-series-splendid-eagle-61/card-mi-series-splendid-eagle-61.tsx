export interface CardMiSeriesSplendidEagle61Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardMiSeriesSplendidEagle61({ text = "Upgrade", className }: CardMiSeriesSplendidEagle61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-mi-series-splendid-eagle-61 " + className : "puzel-uiverse-card-mi-series-splendid-eagle-61"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <p className="title">GPT Plus</p>
        <p className="price">$20<span>/month</span></p>
        <p className="description">Access to GPT-4, our most capable model. Faster response speed.</p>
        <b className="offer">Act fast! Offer ends on October 25, 2023.</b>
        {" "}
        <a className="subscribe-button" href="#">{text}</a>
        <div className="ribbon-wrap"><div className="ribbon">Special Offer!</div></div>
      </div>
    </div>
  )
}
