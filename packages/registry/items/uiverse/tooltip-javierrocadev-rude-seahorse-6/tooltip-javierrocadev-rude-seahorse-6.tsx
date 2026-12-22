export interface TooltipJavierrocadevRudeSeahorse6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TooltipJavierrocadevRudeSeahorse6({ text = "uiverse", className }: TooltipJavierrocadevRudeSeahorse6Props) {
  return (
    <div
      className={className ? "puzel-uiverse-tooltip-javierrocadev-rude-seahorse-6 " + className : "puzel-uiverse-tooltip-javierrocadev-rude-seahorse-6"}
      style={{ display: "contents" }}
    >
      <div className="tooltip-container">
        <div className="tooltip">
          LET'S CREATE!{" "}
          <span className="tooltip-item">1 - Explore</span>
          {" "}
          <span className="tooltip-item">2 - Have fun!</span>
        </div>
        <button className="btn">{text}</button>
      </div>
    </div>
  )
}
