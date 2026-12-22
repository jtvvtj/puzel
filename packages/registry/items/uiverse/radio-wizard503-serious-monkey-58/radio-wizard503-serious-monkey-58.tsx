export interface RadioWizard503SeriousMonkey58Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioWizard503SeriousMonkey58({ text = "Dreaming", className }: RadioWizard503SeriousMonkey58Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-wizard503-serious-monkey-58 " + className : "puzel-uiverse-radio-wizard503-serious-monkey-58"}
      style={{ display: "contents" }}
    >
      <div className="box">
        <div className="radio-input">
          <input name="challenge" value="Option 1" type="radio" id="1id" />
          {" "}
          <label htmlFor="1id">Never</label>
          <br />
          <input name="challenge" value="Option 2" type="radio" id="2id" />
          {" "}
          <label htmlFor="2id">Stop</label>
          <br />
          <input name="challenge" value="Option 3" type="radio" id="3id" />
          {" "}
          <label htmlFor="3id">{text}</label>
          <br />
        </div>
      </div>
    </div>
  )
}
