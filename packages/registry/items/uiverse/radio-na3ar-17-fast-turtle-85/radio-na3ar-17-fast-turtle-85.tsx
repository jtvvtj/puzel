export interface RadioNa3ar17FastTurtle85Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioNa3ar17FastTurtle85({ text = "Designer", className }: RadioNa3ar17FastTurtle85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-na3ar-17-fast-turtle-85 " + className : "puzel-uiverse-radio-na3ar-17-fast-turtle-85"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <label className="label">
          <input type="radio" id="value-1" defaultChecked name="value-radio" value="value-1" />
          <p className="text">{text}</p>
        </label>
        {" "}
        <label className="label">
          <input type="radio" id="value-2" name="value-radio" value="value-2" />
          <p className="text">Student</p>
        </label>
        {" "}
        <label className="label">
          <input type="radio" id="value-3" name="value-radio" value="value-3" />
          <p className="text">Teacher</p>
        </label>
      </div>
    </div>
  )
}
