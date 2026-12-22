export interface CardStevebloxDangerousWarthog85Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardStevebloxDangerousWarthog85({ text = "Click me", className }: CardStevebloxDangerousWarthog85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-steveblox-dangerous-warthog-85 " + className : "puzel-uiverse-card-steveblox-dangerous-warthog-85"}
      style={{ display: "contents" }}
    >
      <div className="card">{text}</div>
    </div>
  )
}
