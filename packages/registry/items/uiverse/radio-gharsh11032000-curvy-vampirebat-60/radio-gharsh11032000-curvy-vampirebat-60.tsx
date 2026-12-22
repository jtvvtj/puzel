export interface RadioGharsh11032000CurvyVampirebat60Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioGharsh11032000CurvyVampirebat60({ text = "Svelte", className }: RadioGharsh11032000CurvyVampirebat60Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-gharsh11032000-curvy-vampirebat-60 " + className : "puzel-uiverse-radio-gharsh11032000-curvy-vampirebat-60"}
      style={{ display: "contents" }}
    >
      <div className="radio-buttons-container">
        <div className="radio-button">
          <input name="radio-group" id="radio2" className="radio-button__input" type="radio" />
          {" "}
          <label htmlFor="radio2" className="radio-button__label">
            <span className="radio-button__custom" />
            {" "}Next
          </label>
        </div>
        <div className="radio-button">
          <input name="radio-group" id="radio1" className="radio-button__input" type="radio" />
          {" "}
          <label htmlFor="radio1" className="radio-button__label">
            <span className="radio-button__custom" />
            {" "}
            {text}
          </label>
        </div>
        <div className="radio-button">
          <input name="radio-group" id="radio3" className="radio-button__input" type="radio" />
          {" "}
          <label htmlFor="radio3" className="radio-button__label">
            <span className="radio-button__custom" />
            {" "}Remix
          </label>
        </div>
      </div>
    </div>
  )
}
