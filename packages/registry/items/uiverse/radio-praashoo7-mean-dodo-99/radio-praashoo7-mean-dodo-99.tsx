export interface RadioPraashoo7MeanDodo99Props {
  /** Clase CSS */
  className?: string
}

export function RadioPraashoo7MeanDodo99({ className }: RadioPraashoo7MeanDodo99Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-praashoo7-mean-dodo-99 " + className : "puzel-uiverse-radio-praashoo7-mean-dodo-99"}
      style={{ display: "contents" }}
    >
      <div className="main">
        <label className="switch">
          <input type="radio" name="value-radio" />
          <div className="button"><div className="light" /><div className="dots" /></div>
        </label>
        {" "}
        <label className="switch1">
          <input type="radio" defaultChecked name="value-radio" />
          <div className="button"><div className="light" /><div className="dots" /></div>
        </label>
        {" "}
        <label className="switch2">
          <input type="radio" name="value-radio" />
          <div className="button"><div className="light" /><div className="dots" /></div>
        </label>
        <div className="back" />
      </div>
    </div>
  )
}
