export interface CardOmarAlghaishPoliteCat34Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardOmarAlghaishPoliteCat34({ text = "Hover", className }: CardOmarAlghaishPoliteCat34Props) {
  return (
    <div
      className={className ? "tgh-uiverse-card-omar-alghaish-polite-cat-34 " + className : "tgh-uiverse-card-omar-alghaish-polite-cat-34"}
      style={{ display: "contents" }}
    >
      <div className="card"><div className="card-info"><p>{text}</p></div></div>
    </div>
  )
}
