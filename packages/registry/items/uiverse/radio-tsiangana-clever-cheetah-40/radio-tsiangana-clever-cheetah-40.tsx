export interface RadioTsianganaCleverCheetah40Props {
  /** Clase CSS */
  className?: string
}

export function RadioTsianganaCleverCheetah40({ className }: RadioTsianganaCleverCheetah40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-tsiangana-clever-cheetah-40 " + className : "puzel-uiverse-radio-tsiangana-clever-cheetah-40"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <div className="container">
          <label>
            <input value="value-1" name="value-radio" defaultChecked id="value-1" type="radio" />
            <div className="loader" />
          </label>
          {" "}
          <label>
            <input value="value-2" name="value-radio" id="value-2" type="radio" />
            <div className="loader" />
          </label>
          {" "}
          <label>
            <input value="value-3" name="value-radio" id="value-3" type="radio" />
            <div className="loader" />
          </label>
        </div>
      </div>
    </div>
  )
}
