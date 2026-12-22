export interface CardXantha01WiseCrab55Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardXantha01WiseCrab55({ text = "Welcome to this card where i have made use of the \"Hover\" effect to add some really cool interactions to it. Enjoy", className }: CardXantha01WiseCrab55Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-xantha01-wise-crab-55 " + className : "puzel-uiverse-card-xantha01-wise-crab-55"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="details">
          <div className="cardHeader">CSS Hover Animation</div>
          <div className="cardText">{text}</div>
          <div className="button">Learn More</div>
        </div>
      </div>
    </div>
  )
}
