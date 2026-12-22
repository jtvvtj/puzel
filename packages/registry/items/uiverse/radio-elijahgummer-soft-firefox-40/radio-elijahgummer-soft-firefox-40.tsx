export interface RadioElijahgummerSoftFirefox40Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioElijahgummerSoftFirefox40({ text = "Middle", className }: RadioElijahgummerSoftFirefox40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-elijahgummer-soft-firefox-40 " + className : "puzel-uiverse-radio-elijahgummer-soft-firefox-40"}
      style={{ display: "contents" }}
    >
      <div className="btn-group">
        <button className="btn left" type="button">Left</button>
        {" "}
        <button className="btn middle" type="button">{text}</button>
        {" "}
        <button className="btn right" type="button">Right</button>
      </div>
    </div>
  )
}
