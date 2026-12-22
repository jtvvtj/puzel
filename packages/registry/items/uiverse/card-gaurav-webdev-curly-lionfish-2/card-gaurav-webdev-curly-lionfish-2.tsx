export interface CardGauravWebdevCurlyLionfish2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardGauravWebdevCurlyLionfish2({ text = "Hover Me", className }: CardGauravWebdevCurlyLionfish2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-gaurav-webdev-curly-lionfish-2 " + className : "puzel-uiverse-card-gaurav-webdev-curly-lionfish-2"}
      style={{ display: "contents" }}
    >
      <div className="card"><p className="c-txt">{text}</p></div>
    </div>
  )
}
