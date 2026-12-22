export interface TooltipNeerajbaniwalGentleTurkey54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipNeerajbaniwalGentleTurkey54({ text = "Uiverse.io", className }: TooltipNeerajbaniwalGentleTurkey54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-neerajbaniwal-gentle-turkey-54 " + className : "puzel-uiverse-tooltip-neerajbaniwal-gentle-turkey-54"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">{text}</span>
        {" "}
        <span className="text">@</span>
      </div>
    </div>
  )
}
