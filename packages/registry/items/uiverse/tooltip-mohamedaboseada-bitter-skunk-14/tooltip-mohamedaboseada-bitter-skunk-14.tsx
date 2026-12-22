export interface TooltipMohamedaboseadaBitterSkunk14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipMohamedaboseadaBitterSkunk14({ text = "Got It", className }: TooltipMohamedaboseadaBitterSkunk14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-mohamedaboseada-bitter-skunk-14 " + className : "puzel-uiverse-tooltip-mohamedaboseada-bitter-skunk-14"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <div className="tooltip">
          <p>This is a test</p>
          <button>{text}</button>
          <div className="line" />
        </div>
        <span className="text">Tooltip</span>
      </div>
    </div>
  )
}
