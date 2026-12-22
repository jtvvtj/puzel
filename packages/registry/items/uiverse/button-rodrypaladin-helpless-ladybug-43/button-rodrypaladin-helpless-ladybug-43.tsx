export interface ButtonRodrypaladinHelplessLadybug43Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonRodrypaladinHelplessLadybug43({ text = "Button", className }: ButtonRodrypaladinHelplessLadybug43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-rodrypaladin-helpless-ladybug-43 " + className : "puzel-uiverse-button-rodrypaladin-helpless-ladybug-43"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="button__int"><span className="button__span">{text}</span></div>
      </button>
    </div>
  )
}
