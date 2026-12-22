export interface CardFrmBotSoftRabbit4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardFrmBotSoftRabbit4({ text = "Card", className }: CardFrmBotSoftRabbit4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-frm-bot-soft-rabbit-4 " + className : "puzel-uiverse-card-frm-bot-soft-rabbit-4"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="img-container">
          <div className="img" />
          <div className="description card"><span className="title">{text}</span></div>
        </div>
      </div>
    </div>
  )
}
