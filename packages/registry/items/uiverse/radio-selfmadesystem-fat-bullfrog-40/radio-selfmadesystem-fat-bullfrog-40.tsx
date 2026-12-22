export interface RadioSelfmadesystemFatBullfrog40Props {
  /** Clase CSS */
  className?: string
}

export function RadioSelfmadesystemFatBullfrog40({ className }: RadioSelfmadesystemFatBullfrog40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-selfmadesystem-fat-bullfrog-40 " + className : "puzel-uiverse-radio-selfmadesystem-fat-bullfrog-40"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <label className="container">
          <svg><rect className="hi" pathLength="800" /></svg>
          {" "}
          <input type="radio" id="value-1" name="value-radio" defaultChecked value="value-1" />
        </label>
        {" "}
        <label className="container">
          <svg><rect className="hi" pathLength="600" /></svg>
          {" "}
          <input type="radio" id="value-2" name="value-radio" value="value-2" />
        </label>
        {" "}
        <label className="container">
          <svg><rect className="hi" pathLength="700" /></svg>
          {" "}
          <input type="radio" id="value-3" name="value-radio" value="value-3" />
        </label>
      </div>
    </div>
  )
}
