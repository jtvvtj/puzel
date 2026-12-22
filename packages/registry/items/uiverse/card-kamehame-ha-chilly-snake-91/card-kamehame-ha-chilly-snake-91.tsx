export interface CardKamehameHaChillySnake91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardKamehameHaChillySnake91({ text = "Lorem Ipsum", className }: CardKamehameHaChillySnake91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-kamehame-ha-chilly-snake-91 " + className : "puzel-uiverse-card-kamehame-ha-chilly-snake-91"}
      style={{ display: "contents" }}
    >
      <div className="cards">
        <div className="card red">
          <p className="tip">Hover Me</p>
          <p className="second-text">{text}</p>
        </div>
        <div className="card blue">
          <p className="tip">Hover Me</p>
          <p className="second-text">Lorem Ipsum</p>
        </div>
        <div className="card green">
          <p className="tip">Hover Me</p>
          <p className="second-text">Lorem Ipsum</p>
        </div>
      </div>
    </div>
  )
}
