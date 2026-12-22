export interface TooltipQuezaquoBitterWolverine27Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipQuezaquoBitterWolverine27({ text = "Heyy👋", className }: TooltipQuezaquoBitterWolverine27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-quezaquo-bitter-wolverine-27 " + className : "puzel-uiverse-tooltip-quezaquo-bitter-wolverine-27"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <span className="hover-me">Hover me !</span>
        <div className="tooltip"><p>{text}</p></div>
      </div>
    </div>
  )
}
