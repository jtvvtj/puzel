export interface TooltipMrez321NiceStingray21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipMrez321NiceStingray21({ text = "Hey There!", className }: TooltipMrez321NiceStingray21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-mrez321-nice-stingray-21 " + className : "puzel-uiverse-tooltip-mrez321-nice-stingray-21"}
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
