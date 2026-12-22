export interface RadioLilarestSoftBaboon75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioLilarestSoftBaboon75({ text = "1", className }: RadioLilarestSoftBaboon75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-lilarest-soft-baboon-75 " + className : "puzel-uiverse-radio-lilarest-soft-baboon-75"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <div className="glass"><div className="glass-inner" /></div>
        <div className="selector">
          <div className="choice">
            <div>
              <input
                type="radio"
                id="one"
                name="number-selector"
                value="one"
                defaultChecked
                className="choice-circle"
              />
              <div className="ball" />
            </div>
            <label className="choice-name" htmlFor="one">{text}</label>
          </div>
          <div className="choice">
            <div>
              <input
                type="radio"
                id="two"
                name="number-selector"
                value="two"
                className="choice-circle"
              />
              <div className="ball" />
            </div>
            <label className="choice-name">2</label>
          </div>
          <div className="choice">
            <div>
              <input
                type="radio"
                id="three"
                name="number-selector"
                value="three"
                className="choice-circle"
              />
              <div className="ball" />
            </div>
            <label className="choice-name" htmlFor="three">3</label>
          </div>
        </div>
      </div>
    </div>
  )
}
