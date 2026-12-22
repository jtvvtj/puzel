export interface CardJoeHerbertNewGoose94Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardJoeHerbertNewGoose94({ text = "1", className }: CardJoeHerbertNewGoose94Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-joe-herbert-new-goose-94 " + className : "puzel-uiverse-card-joe-herbert-new-goose-94"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="child card-1">{text}</div>
        <div className="child card-2">2</div>
        <div className="child card-3">3</div>
      </div>
    </div>
  )
}
