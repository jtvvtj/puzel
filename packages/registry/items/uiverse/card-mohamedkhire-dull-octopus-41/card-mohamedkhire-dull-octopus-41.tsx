export interface CardMohamedkhireDullOctopus41Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardMohamedkhireDullOctopus41({ text = "Hover Me", className }: CardMohamedkhireDullOctopus41Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-mohamedkhire-dull-octopus-41 " + className : "puzel-uiverse-card-mohamedkhire-dull-octopus-41"}
      style={{ display: "contents" }}
    >
      <div className="cards">
        <div className="card red"><p className="tip">{text}</p></div>
        <div className="card blue"><p className="tip">Hover Me</p></div>
        <div className="card green"><p className="tip">Hover Me</p></div>
      </div>
    </div>
  )
}
