export interface CardShlomo20WetTreefrog28Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardShlomo20WetTreefrog28({ text = "Card Header", className }: CardShlomo20WetTreefrog28Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-shlomo20-wet-treefrog-28 " + className : "puzel-uiverse-card-shlomo20-wet-treefrog-28"}
      style={{ display: "contents" }}
    >
      <div className="cards">
        <div className="card one">
          <div className="cardDetails">
            <div className="cardDetailsHaeder">{text}</div>
            <div className="cardDetailsButton">Click me</div>
          </div>
        </div>
        <div className="card two">
          <div className="cardDetails">
            <div className="cardDetailsHaeder">Card Header</div>
            <div className="cardDetailsButton">Click me</div>
          </div>
        </div>
        <div className="card three">
          <div className="cardDetails">
            <div className="cardDetailsHaeder">Card Header</div>
            <div className="cardDetailsButton">Click me</div>
          </div>
        </div>
      </div>
    </div>
  )
}
