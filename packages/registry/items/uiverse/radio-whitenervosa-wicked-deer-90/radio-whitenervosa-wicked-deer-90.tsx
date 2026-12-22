export interface RadioWhitenervosaWickedDeer90Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioWhitenervosaWickedDeer90({ text = "Option", className }: RadioWhitenervosaWickedDeer90Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-whitenervosa-wicked-deer-90 " + className : "puzel-uiverse-radio-whitenervosa-wicked-deer-90"}
      style={{ display: "contents" }}
    >
      <div className="customCheckBoxHolder">
        <input className="customCheckBoxInput" id="cCB1" type="checkbox" />
        {" "}
        <label className="customCheckBoxWrapper" htmlFor="cCB1">
          <div className="customCheckBox"><div className="inner">{text}</div></div>
        </label>
        {" "}
        <input className="customCheckBoxInput" id="cCB2" type="checkbox" />
        {" "}
        <label className="customCheckBoxWrapper" htmlFor="cCB2">
          <div className="customCheckBox"><div className="inner">Option</div></div>
        </label>
        {" "}
        <input className="customCheckBoxInput" id="cCB3" type="checkbox" />
        {" "}
        <label className="customCheckBoxWrapper" htmlFor="cCB3">
          <div className="customCheckBox"><div className="inner">Option</div></div>
        </label>
      </div>
    </div>
  )
}
