export interface CardSpacious74SpottyCrab93Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSpacious74SpottyCrab93({ text = "⚠ Always follow traffic rules.", className }: CardSpacious74SpottyCrab93Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-spacious74-spotty-crab-93 " + className : "puzel-uiverse-card-spacious74-spotty-crab-93"}
      style={{ display: "contents" }}
    >
      <div className="card"><div className="shadow">{text}</div></div>
    </div>
  )
}
