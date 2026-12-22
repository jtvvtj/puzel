export interface RadioSandeepgopanFluffyCatfish36Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSandeepgopanFluffyCatfish36({ text = "Option 1", className }: RadioSandeepgopanFluffyCatfish36Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-sandeepgopan-fluffy-catfish-36 " + className : "puzel-uiverse-radio-sandeepgopan-fluffy-catfish-36"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <label className="radio-compont">
          <input type="radio" id="value-1" className="radiostyle" name="value-radio" value="value-1" />
          <div className="radio-text">{text}</div>
        </label>
        {" "}
        <label className="radio-compont">
          <input type="radio" id="value-2" className="radiostyle" name="value-radio" value="value-2" />
          <div className="radio-text">Option 2</div>
        </label>
        {" "}
        <label className="radio-compont">
          <input type="radio" id="value-3" className="radiostyle" name="value-radio" value="value-3" />
          <div className="radio-text">Option 3</div>
        </label>
      </div>
    </div>
  )
}
