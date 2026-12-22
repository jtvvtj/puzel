export interface TooltipJohnliterCleverLizard46Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipJohnliterCleverLizard46({ text = "Uiverse.io", className }: TooltipJohnliterCleverLizard46Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-johnliter-clever-lizard-46 " + className : "puzel-uiverse-tooltip-johnliter-clever-lizard-46"}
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
