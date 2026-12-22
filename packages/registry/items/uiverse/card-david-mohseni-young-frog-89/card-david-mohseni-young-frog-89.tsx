export interface CardDavidMohseniYoungFrog89Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardDavidMohseniYoungFrog89({ text = "II", className }: CardDavidMohseniYoungFrog89Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-david-mohseni-young-frog-89 " + className : "puzel-uiverse-card-david-mohseni-young-frog-89"}
      style={{ display: "contents" }}
    >
      <div className="face">
        <p className="v-index">{text}</p>
        <p className="h-index">II</p>
        <div className="hand">
          <div className="hand">
            <div className="hour" />
            <div className="minute" />
            <div className="second" />
          </div>
        </div>
      </div>
    </div>
  )
}
