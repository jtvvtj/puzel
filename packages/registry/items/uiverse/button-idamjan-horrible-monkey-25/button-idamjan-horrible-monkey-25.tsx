export interface ButtonIdamjanHorribleMonkey25Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonIdamjanHorribleMonkey25({ text = "u", className }: ButtonIdamjanHorribleMonkey25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-idamjan-horrible-monkey-25 " + className : "puzel-uiverse-button-idamjan-horrible-monkey-25"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <button>
          <span id="u">{text}</span>
          <span id="n">n</span>
          <span id="i">i</span>
          <span id="v">v</span>
          <span id="e">e</span>
          <span id="r">r</span>
          <span id="s">s</span>
          <span id="ee">e</span>
        </button>
        <div className="moon" />
      </div>
    </div>
  )
}
