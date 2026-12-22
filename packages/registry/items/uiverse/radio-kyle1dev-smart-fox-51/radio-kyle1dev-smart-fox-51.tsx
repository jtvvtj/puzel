export interface RadioKyle1devSmartFox51Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioKyle1devSmartFox51({ text = "Option 1", className }: RadioKyle1devSmartFox51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-kyle1dev-smart-fox-51 " + className : "puzel-uiverse-radio-kyle1dev-smart-fox-51"}
      style={{ display: "contents" }}
    >
      <div className="custom-radio-group">
        <label className="custom-radio-container">
          <input type="radio" name="custom-radio" value="option1" />
          {" "}
          <span className="custom-radio-checkmark" />
          {" "}
          {text}
        </label>
        {" "}
        <label className="custom-radio-container">
          <input type="radio" name="custom-radio" value="option2" />
          {" "}
          <span className="custom-radio-checkmark" />
          {" "}Option 2
        </label>
        {" "}
        <label className="custom-radio-container">
          <input type="radio" name="custom-radio" value="option3" />
          {" "}
          <span className="custom-radio-checkmark" />
          {" "}Option 3
        </label>
      </div>
    </div>
  )
}
