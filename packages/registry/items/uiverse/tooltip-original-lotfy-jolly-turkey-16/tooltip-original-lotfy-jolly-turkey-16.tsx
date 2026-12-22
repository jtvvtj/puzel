export interface TooltipOriginalLotfyJollyTurkey16Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipOriginalLotfyJollyTurkey16({ text = "this is a test", className }: TooltipOriginalLotfyJollyTurkey16Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-original-lotfy-jolly-turkey-16 " + className : "puzel-uiverse-tooltip-original-lotfy-jolly-turkey-16"}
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
