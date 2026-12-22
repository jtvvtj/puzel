export interface ButtonWang3616359gitBrightTurkey74Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonWang3616359gitBrightTurkey74({ text = "SEND", className }: ButtonWang3616359gitBrightTurkey74Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-wang3616359git-bright-turkey-74 " + className : "puzel-uiverse-button-wang3616359git-bright-turkey-74"}
      style={{ display: "contents" }}
    >
      <button className="bt" id="bt"><span className="msg" id="msg" /> {text}</button>
    </div>
  )
}
