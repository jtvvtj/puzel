export interface TooltipYassin6upRareGoose44Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipYassin6upRareGoose44({ text = "Uiverse.io", className }: TooltipYassin6upRareGoose44Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-yassin6up-rare-goose-44 " + className : "puzel-uiverse-tooltip-yassin6up-rare-goose-44"}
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
