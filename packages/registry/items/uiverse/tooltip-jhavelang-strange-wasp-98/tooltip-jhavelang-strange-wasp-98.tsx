export interface TooltipJhavelangStrangeWasp98Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipJhavelangStrangeWasp98({ text = "Uiverse.io", className }: TooltipJhavelangStrangeWasp98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-jhavelang-strange-wasp-98 " + className : "puzel-uiverse-tooltip-jhavelang-strange-wasp-98"}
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
