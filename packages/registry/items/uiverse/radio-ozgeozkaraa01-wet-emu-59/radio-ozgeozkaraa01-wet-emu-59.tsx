export interface RadioOzgeozkaraa01WetEmu59Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioOzgeozkaraa01WetEmu59({ text = "Option 1", className }: RadioOzgeozkaraa01WetEmu59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-ozgeozkaraa01-wet-emu-59 " + className : "puzel-uiverse-radio-ozgeozkaraa01-wet-emu-59"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="custom-radio">
          <input type="radio" id="radio-1" name="tabs" defaultChecked />
          {" "}
          <label className="radio-label" htmlFor="radio-1">
            <div className="radio-circle" />
            <span className="radio-text">{text}</span>
          </label>
          {" "}
          <input type="radio" id="radio-2" name="tabs" />
          {" "}
          <label className="radio-label" htmlFor="radio-2">
            <div className="radio-circle" />
            <span className="radio-text">Option 2</span>
          </label>
          {" "}
          <input type="radio" id="radio-3" name="tabs" />
          {" "}
          <label className="radio-label" htmlFor="radio-3">
            <div className="radio-circle" />
            <span className="radio-text">Option 3</span>
          </label>
        </div>
      </div>
    </div>
  )
}
