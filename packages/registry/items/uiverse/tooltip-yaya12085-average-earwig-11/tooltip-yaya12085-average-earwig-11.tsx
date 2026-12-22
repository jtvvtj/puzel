export interface TooltipYaya12085AverageEarwig11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipYaya12085AverageEarwig11({ text = "Uiverse.io", className }: TooltipYaya12085AverageEarwig11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-yaya12085-average-earwig-11 " + className : "puzel-uiverse-tooltip-yaya12085-average-earwig-11"}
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
