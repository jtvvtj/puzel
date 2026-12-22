export interface RadioGharsh11032000MoodyDog23Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioGharsh11032000MoodyDog23({ text = "Angular", className }: RadioGharsh11032000MoodyDog23Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-gharsh11032000-moody-dog-23 " + className : "puzel-uiverse-radio-gharsh11032000-moody-dog-23"}
      style={{ display: "contents" }}
    >
      <div className="radio-button-container">
        <div className="radio-button">
          <input type="radio" className="radio-button__input" id="radio1" name="radio-group" />
          {" "}
          <label className="radio-button__label" htmlFor="radio1">
            <span className="radio-button__custom" />
            {" "}React
          </label>
        </div>
        <div className="radio-button">
          <input type="radio" className="radio-button__input" id="radio2" name="radio-group" />
          {" "}
          <label className="radio-button__label" htmlFor="radio2">
            <span className="radio-button__custom" />
            {" "}
            {text}
          </label>
        </div>
        <div className="radio-button">
          <input type="radio" className="radio-button__input" id="radio3" name="radio-group" />
          {" "}
          <label className="radio-button__label" htmlFor="radio3">
            <span className="radio-button__custom" />
            {" "}Vue
          </label>
        </div>
      </div>
    </div>
  )
}
