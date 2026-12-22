export interface RadioAadiumMassiveTurtle43Props {
  /** Clase CSS */
  className?: string
}

export function RadioAadiumMassiveTurtle43({ className }: RadioAadiumMassiveTurtle43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-aadium-massive-turtle-43 " + className : "puzel-uiverse-radio-aadium-massive-turtle-43"}
      style={{ display: "contents" }}
    >
      <label className="container" id="left">
        <input type="radio" name="my-radio-button" />
        <div className="selected" id="leftradio" />
      </label>
      <label className="container" id="middle">
        <input type="radio" name="my-radio-button" />
        <div className="selected" id="middleradio" />
      </label>
      <label className="container" id="right">
        <input type="radio" name="my-radio-button" />
        <div className="selected" id="rightradio" />
      </label>
    </div>
  )
}
