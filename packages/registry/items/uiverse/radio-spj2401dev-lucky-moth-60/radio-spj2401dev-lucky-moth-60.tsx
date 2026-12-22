export interface RadioSpj2401devLuckyMoth60Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSpj2401devLuckyMoth60({ text = "Frameworks", className }: RadioSpj2401devLuckyMoth60Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-spj2401dev-lucky-moth-60 " + className : "puzel-uiverse-radio-spj2401dev-lucky-moth-60"}
      style={{ display: "contents" }}
    >
      <fieldset>
        <legend>{text}</legend>
        <div className="button-group">
          <input type="radio" id="svelt" name="frameworks" defaultChecked />
          {" "}
          <label htmlFor="svelt">Svelt</label>
        </div>
        <div className="button-group">
          <input type="radio" id="react" name="frameworks" />
          {" "}
          <label htmlFor="react">React</label>
        </div>
        <div className="button-group">
          <input type="radio" id="vue" name="frameworks" />
          {" "}
          <label htmlFor="vue">Vue</label>
        </div>
      </fieldset>
    </div>
  )
}
