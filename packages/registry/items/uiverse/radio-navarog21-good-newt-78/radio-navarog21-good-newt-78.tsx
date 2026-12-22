export interface RadioNavarog21GoodNewt78Props {
  /** Clase CSS */
  className?: string
}

export function RadioNavarog21GoodNewt78({ className }: RadioNavarog21GoodNewt78Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-navarog21-good-newt-78 " + className : "puzel-uiverse-radio-navarog21-good-newt-78"}
      style={{ display: "contents" }}
    >
      <div className="radioContainer">
        <input
          className="radioButton"
          type="radio"
          id="value-1"
          name="value-radio"
          value="value-1"
          defaultChecked
        />
        {" "}
        <label className="container" htmlFor="value-1">
          <div className="border" />
          <div className="border2" />
          <div className="circle" />
        </label>
        {" "}
        <input className="radioButton" type="radio" id="value-2" name="value-radio" value="value-2" />
        {" "}
        <label className="container" htmlFor="value-2">
          <div className="border" />
          <div className="border2" />
          <div className="circle" />
        </label>
        {" "}
        <input className="radioButton" type="radio" id="value-3" name="value-radio" value="value-3" />
        {" "}
        <label className="container" htmlFor="value-3">
          <div className="border" />
          <div className="border2" />
          <div className="circle" />
        </label>
      </div>
    </div>
  )
}
