export interface RadioAadiumSillyBulldog25Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioAadiumSillyBulldog25({ text = "Bottom", className }: RadioAadiumSillyBulldog25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-aadium-silly-bulldog-25 " + className : "puzel-uiverse-radio-aadium-silly-bulldog-25"}
      style={{ display: "contents" }}
    >
      <label id="topleft" className="container">
        <input name="my-radio-button" type="radio" />
        {" "}
        <label id="tl">Top<br />Left</label>
        <div className="selected" />
      </label>
      <label id="topright" className="container">
        <input name="my-radio-button" type="radio" />
        {" "}
        <label id="tr">Top<br />Right</label>
        <div className="selected" />
      </label>
      <br />
      <br />
      <label id="bottomleft" className="container">
        <input name="my-radio-button" type="radio" />
        {" "}
        <label id="bl">{text}<br />Left</label>
        <div className="selected" />
      </label>
      <label id="bottomright" className="container">
        <input name="my-radio-button" type="radio" />
        {" "}
        <label id="br">Bottom<br />Right</label>
        <div className="selected" />
      </label>
    </div>
  )
}
