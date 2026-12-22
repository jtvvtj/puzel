export interface RadioPeary74QuietPug68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioPeary74QuietPug68({ text = "Moon", className }: RadioPeary74QuietPug68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-peary74-quiet-pug-68 " + className : "puzel-uiverse-radio-peary74-quiet-pug-68"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <label className="radio-component">
          <input value="value-1" name="RadioV" className="radiostyle" id="value-1" type="radio" />
          {" "}
          <span className="RadioBtn">
            <div className="radioTxt1">Sun</div>
            <span className="crater Krt2" />
          </span>
        </label>
        {" "}
        <label className="radio-component">
          <input value="value-2" name="RadioV" className="radiostyle" id="value-2" type="radio" />
          {" "}
          <span className="RadioBtn2">
            <div className="radioTxt2">{text}</div>
            <span className="crater Krt1" />
            {" "}
            <span className="crater Krt2" />
            {" "}
            <span className="crater Krt3" />
          </span>
        </label>
        {" "}
        <label className="radio-component">
          <input value="value-3" name="RadioV" className="radiostyle" id="value-3" type="radio" />
          {" "}
          <span className="RadioBtn3">
            <div className="radioTxt3">Dark</div>
            <span className="crater Krt3" />
          </span>
        </label>
      </div>
    </div>
  )
}
