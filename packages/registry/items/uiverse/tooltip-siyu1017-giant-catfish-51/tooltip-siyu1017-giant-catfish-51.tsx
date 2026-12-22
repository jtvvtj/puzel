export interface TooltipSiyu1017GiantCatfish51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipSiyu1017GiantCatfish51({ text = "Uiverse.io", className }: TooltipSiyu1017GiantCatfish51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-siyu1017-giant-catfish-51 " + className : "puzel-uiverse-tooltip-siyu1017-giant-catfish-51"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">{text}</span>
        {" "}
        <span className="text">Tooltip</span>
      </div>
    </div>
  )
}
