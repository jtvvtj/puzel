export interface CardRodrypaladinNastyTurkey29Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardRodrypaladinNastyTurkey29({ text = "More info", className }: CardRodrypaladinNastyTurkey29Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-rodrypaladin-nasty-turkey-29 " + className : "puzel-uiverse-card-rodrypaladin-nasty-turkey-29"}
      style={{ display: "contents" }}
    >
      <article className="card">
        <div className="card-int">
          <span className="card__span">Category</span>
          <div className="img" />
          <div className="card-data">
            <p className="title">This is a test title</p>
            <p>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
            </p>
            <button className="button">{text}</button>
          </div>
        </div>
      </article>
    </div>
  )
}
