export interface TooltipTheleaderofenemyRottenLiger72Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipTheleaderofenemyRottenLiger72({ text = "Uiverse.io", className }: TooltipTheleaderofenemyRottenLiger72Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-theleaderofenemy-rotten-liger-72 " + className : "puzel-uiverse-tooltip-theleaderofenemy-rotten-liger-72"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="text">Tooltip</span>
        {" "}
        <span className="tooltip">{text}</span>
      </div>
    </div>
  )
}
