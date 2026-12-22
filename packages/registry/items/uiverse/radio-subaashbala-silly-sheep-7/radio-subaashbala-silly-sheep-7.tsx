export interface RadioSubaashbalaSillySheep7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSubaashbalaSillySheep7({ text = "1", className }: RadioSubaashbalaSillySheep7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-subaashbala-silly-sheep-7 " + className : "puzel-uiverse-radio-subaashbala-silly-sheep-7"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <div className="radio-input-path">
          <div className="radioContainer1 radioContainer">
            <label className="label1" htmlFor="value-1">{text}</label>
            {" "}
            <input className="radio1" value="value-1" name="value-radio" id="value-1" type="radio" />
          </div>
          <div className="radioContainer radioContainer2">
            <label className="label2" htmlFor="value-2">2</label>
            {" "}
            <input className="radio2" value="value-2" name="value-radio" id="value-2" type="radio" />
          </div>
          <div className="radioContainer radioContainer3">
            <label className="label3" htmlFor="value-3">3</label>
            {" "}
            <input className="radio3" value="value-3" name="value-radio" id="value-3" type="radio" />
          </div>
          <div className="radioContainer radioContainer4">
            <label className="label4" htmlFor="value-4">4</label>
            {" "}
            <input className="radio4" value="value-4" name="value-radio" id="value-4" type="radio" />
          </div>
          <div className="radioContainer radioContainer5">
            <label className="label5" htmlFor="value-5">5</label>
            {" "}
            <input className="radio5" value="value-5" name="value-radio" id="value-5" type="radio" />
          </div>
        </div>
        <div className="knob"><div className="center" /></div>
      </div>
    </div>
  )
}
