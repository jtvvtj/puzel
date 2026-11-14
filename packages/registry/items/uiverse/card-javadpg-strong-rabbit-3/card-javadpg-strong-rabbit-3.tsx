export interface CardJavadpgStrongRabbit3Props {
  /** Clase CSS */
  className?: string
}

export function CardJavadpgStrongRabbit3({ className }: CardJavadpgStrongRabbit3Props) {
  return (
    <div
      className={className ? "tgh-uiverse-card-javadpg-strong-rabbit-3 " + className : "tgh-uiverse-card-javadpg-strong-rabbit-3"}
      style={{ display: "contents" }}
    >
      <div className="card1" />
    </div>
  )
}
