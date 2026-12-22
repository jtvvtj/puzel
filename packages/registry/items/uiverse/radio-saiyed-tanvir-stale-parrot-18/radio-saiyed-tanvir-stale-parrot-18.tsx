export interface RadioSaiyedTanvirStaleParrot18Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSaiyedTanvirStaleParrot18({ text = "Yes", className }: RadioSaiyedTanvirStaleParrot18Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-saiyed-tanvir-stale-parrot-18 " + className : "puzel-uiverse-radio-saiyed-tanvir-stale-parrot-18"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="pane">
          <label className="label">
            <span>{text}</span>
            {" "}
            <input id="left" className="input" name="radio" type="radio" />
          </label>
          {" "}
          <label className="label">
            <span>No</span>
            {" "}
            <input id="middle" className="input" defaultChecked name="radio" type="radio" />
          </label>
          {" "}
          <label className="label">
            <span>Idk</span>
            {" "}
            <input id="right" className="input" name="radio" type="radio" />
          </label>
          {" "}
          <span className="selection" />
        </div>
      </div>
    </div>
  )
}
