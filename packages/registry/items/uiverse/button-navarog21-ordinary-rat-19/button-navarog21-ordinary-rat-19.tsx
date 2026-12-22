export interface ButtonNavarog21OrdinaryRat19Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNavarog21OrdinaryRat19({ text = "P L A Y", className }: ButtonNavarog21OrdinaryRat19Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-navarog21-ordinary-rat-19 " + className : "puzel-uiverse-button-navarog21-ordinary-rat-19"}
      style={{ display: "contents" }}
    >
      <button>
        {text}
        <div id="clip">
          <div id="leftTop" className="corner" />
          <div id="rightBottom" className="corner" />
          <div id="rightTop" className="corner" />
          <div id="leftBottom" className="corner" />
        </div>
        <span id="rightArrow" className="arrow" />
        {" "}
        <span id="leftArrow" className="arrow" />
      </button>
    </div>
  )
}
