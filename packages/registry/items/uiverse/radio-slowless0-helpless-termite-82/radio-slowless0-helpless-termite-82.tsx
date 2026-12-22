export interface RadioSlowless0HelplessTermite82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSlowless0HelplessTermite82({ text = "Earth", className }: RadioSlowless0HelplessTermite82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-slowless0-helpless-termite-82 " + className : "puzel-uiverse-radio-slowless0-helpless-termite-82"}
      style={{ display: "contents" }}
    >
      <div>
        <label className="rad-label">
          <input type="radio" className="rad-input" name="rad" />
          <div className="rad-design" />
          <div className="rad-text">Air</div>
        </label>
        {" "}
        <label className="rad-label">
          <input type="radio" className="rad-input" name="rad" />
          <div className="rad-design" />
          <div className="rad-text">{text}</div>
        </label>
        {" "}
        <label className="rad-label">
          <input type="radio" className="rad-input" name="rad" />
          <div className="rad-design" />
          <div className="rad-text">Water</div>
        </label>
      </div>
    </div>
  )
}
