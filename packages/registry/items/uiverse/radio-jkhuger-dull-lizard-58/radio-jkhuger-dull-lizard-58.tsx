export interface RadioJkhugerDullLizard58Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioJkhugerDullLizard58({ text = "Female", className }: RadioJkhugerDullLizard58Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-jkhuger-dull-lizard-58 " + className : "puzel-uiverse-radio-jkhuger-dull-lizard-58"}
      style={{ display: "contents" }}
    >
      <div className="radio-container">
        <div className="radio-wrapper">
          <label className="radio-button">
            <input id="option1" name="radio-group" type="radio" />
            {" "}
            <span className="radio-checkmark" />
            {" "}
            <span className="radio-label">Male</span>
          </label>
        </div>
        <div className="radio-wrapper">
          <label className="radio-button">
            <input id="option2" name="radio-group" type="radio" />
            {" "}
            <span className="radio-checkmark" />
            {" "}
            <span className="radio-label">{text}</span>
          </label>
        </div>
        <div className="radio-wrapper">
          <label className="radio-button">
            <input id="option3" name="radio-group" type="radio" />
            {" "}
            <span className="radio-checkmark" />
            {" "}
            <span className="radio-label">Other</span>
          </label>
        </div>
      </div>
    </div>
  )
}
