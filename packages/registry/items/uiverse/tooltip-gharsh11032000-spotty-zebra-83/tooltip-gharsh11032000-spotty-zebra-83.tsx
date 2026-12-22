export interface TooltipGharsh11032000SpottyZebra83Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipGharsh11032000SpottyZebra83({ text = "Uiverse.io", className }: TooltipGharsh11032000SpottyZebra83Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-gharsh11032000-spotty-zebra-83 " + className : "puzel-uiverse-tooltip-gharsh11032000-spotty-zebra-83"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <span className="tooltip">{text}</span>
        {" "}
        <span className="text">Tooltip 👆</span>
        {" "}
        <span>Hello! 👋</span>
      </div>
    </div>
  )
}
