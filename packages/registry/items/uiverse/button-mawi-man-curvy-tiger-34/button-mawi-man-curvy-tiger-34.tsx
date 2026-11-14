export interface ButtonMawiManCurvyTiger34Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMawiManCurvyTiger34({ text = "Click Me", className }: ButtonMawiManCurvyTiger34Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-mawi-man-curvy-tiger-34 " + className : "tgh-uiverse-button-mawi-man-curvy-tiger-34"}
      style={{ display: "contents" }}
    >
      <button className="custom-button">{text}</button>
    </div>
  )
}
