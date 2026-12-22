export interface TooltipPiolho123LazyHusky91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipPiolho123LazyHusky91({ text = "Uiverse.io", className }: TooltipPiolho123LazyHusky91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-piolho123-lazy-husky-91 " + className : "puzel-uiverse-tooltip-piolho123-lazy-husky-91"}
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
