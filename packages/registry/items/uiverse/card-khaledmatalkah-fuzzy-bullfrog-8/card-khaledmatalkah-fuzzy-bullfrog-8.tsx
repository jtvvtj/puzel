export interface CardKhaledmatalkahFuzzyBullfrog8Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardKhaledmatalkahFuzzyBullfrog8({ text = "Bottom", className }: CardKhaledmatalkahFuzzyBullfrog8Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-khaledmatalkah-fuzzy-bullfrog-8 " + className : "puzel-uiverse-card-khaledmatalkah-fuzzy-bullfrog-8"}
      style={{ display: "contents" }}
    >
      <div className="cube-container">
        <div className="cube">
          <div className="face front">Front</div>
          <div className="face back">Back</div>
          <div className="face right">Right</div>
          <div className="face left">Left</div>
          <div className="face top">Top</div>
          <div className="face bottom">{text}</div>
        </div>
      </div>
    </div>
  )
}
