export interface CardRodrypaladinPlasticOtter67Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardRodrypaladinPlasticOtter67({ text = "uiverse", className }: CardRodrypaladinPlasticOtter67Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-rodrypaladin-plastic-otter-67 " + className : "puzel-uiverse-card-rodrypaladin-plastic-otter-67"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="btn1" />
        <div className="btn2" />
        <div className="btn3" />
        <div className="btn4" />
        <div className="card-int">
          <div className="hello">Hello <span className="hidden">{text}</span></div>
        </div>
        <div className="top">
          <div className="camera"><div className="int" /></div>
          <div className="speaker" />
        </div>
      </div>
    </div>
  )
}
