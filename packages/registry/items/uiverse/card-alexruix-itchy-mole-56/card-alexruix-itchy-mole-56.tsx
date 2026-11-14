export interface CardAlexruixItchyMole56Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAlexruixItchyMole56({ text = "John Doe", className }: CardAlexruixItchyMole56Props) {
  return (
    <div
      className={className ? "tgh-uiverse-card-alexruix-itchy-mole-56 " + className : "tgh-uiverse-card-alexruix-itchy-mole-56"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="imgbox"><div className="img" /></div>
        <div className="details">
          <h2 className="title">{text}</h2>
          <span className="caption">Developer</span>
        </div>
      </div>
    </div>
  )
}
