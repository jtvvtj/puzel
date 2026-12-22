export interface RadioSpacious74LovelyGoose53Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSpacious74LovelyGoose53({ text = "React", className }: RadioSpacious74LovelyGoose53Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-spacious74-lovely-goose-53 " + className : "puzel-uiverse-radio-spacious74-lovely-goose-53"}
      style={{ display: "contents" }}
    >
      <div className="radio-inputs">
        <label className="radio">
          <input type="radio" name="radio" defaultChecked />
          {" "}
          <span className="name">HTML</span>
        </label>
        {" "}
        <label className="radio">
          <input type="radio" name="radio" />
          {" "}
          <span className="name">{text}</span>
        </label>
        {" "}
        <label className="radio">
          <input type="radio" name="radio" />
          {" "}
          <span className="name">Vue</span>
        </label>
      </div>
    </div>
  )
}
