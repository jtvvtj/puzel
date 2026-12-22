export interface RadioNeerajbaniwalSeriousSheep31Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioNeerajbaniwalSeriousSheep31({ text = "d) all of the above", className }: RadioNeerajbaniwalSeriousSheep31Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-neerajbaniwal-serious-sheep-31 " + className : "puzel-uiverse-radio-neerajbaniwal-serious-sheep-31"}
      style={{ display: "contents" }}
    >
      <div className="radiogroup">
        <div className="wrapper">
          <input value="a" id="a" name="app" type="radio" className="state" />
          {" "}
          <label htmlFor="a" className="label">
            <div className="indicator" />
            <span className="text">a) close</span>
          </label>
        </div>
        <div className="wrapper">
          <input value="b" id="b" name="app" type="radio" className="state" />
          {" "}
          <label htmlFor="b" className="label">
            <div className="indicator" />
            <span className="text">b) remove</span>
          </label>
        </div>
        <div className="wrapper">
          <input value="c" id="c" name="app" type="radio" className="state" />
          {" "}
          <label htmlFor="c" className="label">
            <div className="indicator" />
            <span className="text">c) delete</span>
          </label>
        </div>
        <div className="wrapper">
          <input value="d" id="d" name="app" type="radio" className="state" />
          {" "}
          <label htmlFor="d" className="label">
            <div className="indicator" />
            <span className="text">{text}</span>
          </label>
        </div>
      </div>
    </div>
  )
}
