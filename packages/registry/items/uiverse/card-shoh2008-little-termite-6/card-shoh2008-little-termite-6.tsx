export interface CardShoh2008LittleTermite6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardShoh2008LittleTermite6({ text = "Apply Now", className }: CardShoh2008LittleTermite6Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-shoh2008-little-termite-6 " + className : "puzel-uiverse-card-shoh2008-little-termite-6"}
      style={{ display: "contents" }}
    >
      <div className="card card-5">
        <div className="card__icon">🏆</div>
        <p className="card__exit">※</p>
        <div className="text">Ut aliquip ex ea commodo consequat. Duis aute irure dolor</div>
        <p className="card__apply">
          <a className="card__link" href="#">{text} <i className="fas fa-arrow-right" /></a>
        </p>
      </div>
    </div>
  )
}
