export interface TooltipElijahgummerSlimyBobcat84Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipElijahgummerSlimyBobcat84({ text = "Uiverse.io", className }: TooltipElijahgummerSlimyBobcat84Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-elijahgummer-slimy-bobcat-84 " + className : "puzel-uiverse-tooltip-elijahgummer-slimy-bobcat-84"}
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
