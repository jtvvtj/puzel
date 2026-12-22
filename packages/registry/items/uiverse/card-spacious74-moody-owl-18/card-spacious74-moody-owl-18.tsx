export interface CardSpacious74MoodyOwl18Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSpacious74MoodyOwl18({ text = "Views", className }: CardSpacious74MoodyOwl18Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-spacious74-moody-owl-18 " + className : "puzel-uiverse-card-spacious74-moody-owl-18"}
      style={{ display: "contents" }}
    >
      <div className="outer">
        <div className="dot" />
        <div className="card">
          <div className="ray" />
          <div className="text">750k</div>
          <div>{text}</div>
          <div className="line topl" />
          <div className="line leftl" />
          <div className="line bottoml" />
          <div className="line rightl" />
        </div>
      </div>
    </div>
  )
}
