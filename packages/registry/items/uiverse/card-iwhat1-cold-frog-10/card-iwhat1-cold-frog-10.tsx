export interface CardIwhat1ColdFrog10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardIwhat1ColdFrog10({ text = "Follow Me For More", className }: CardIwhat1ColdFrog10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-iwhat1-cold-frog-10 " + className : "puzel-uiverse-card-iwhat1-cold-frog-10"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="card">
          <div className="front"><p className="front-heading">Front card</p><p>{text}</p></div>
          <div className="back"><p className="back-heading">Back card</p><p>Follow Me For More</p></div>
        </div>
      </div>
    </div>
  )
}
