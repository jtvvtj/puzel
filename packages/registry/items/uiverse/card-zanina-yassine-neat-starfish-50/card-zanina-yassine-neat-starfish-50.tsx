export interface CardZaninaYassineNeatStarfish50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardZaninaYassineNeatStarfish50({ text = "Messadine, Susah", className }: CardZaninaYassineNeatStarfish50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-zanina-yassine-neat-starfish-50 " + className : "puzel-uiverse-card-zanina-yassine-neat-starfish-50"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="container">
          <div className="cloud front">
            <span className="left-front" />
            {" "}
            <span className="right-front" />
          </div>
          <span className="sun sunshine" />
          {" "}
          <span className="sun" />
          <div className="cloud back">
            <span className="left-back" />
            {" "}
            <span className="right-back" />
          </div>
        </div>
        <div className="card-header"><span>{text}<br />Tunisia</span> <span>March 13</span></div>
        <span className="temp">23°</span>
        <div className="temp-scale"><span>Celcius</span></div>
      </div>
    </div>
  )
}
