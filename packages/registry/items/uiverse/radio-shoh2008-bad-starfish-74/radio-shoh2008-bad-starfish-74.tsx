export interface RadioShoh2008BadStarfish74Props {
  /** Clase CSS */
  className?: string
}

export function RadioShoh2008BadStarfish74({ className }: RadioShoh2008BadStarfish74Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-shoh2008-bad-starfish-74 " + className : "puzel-uiverse-radio-shoh2008-bad-starfish-74"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input name="radio" type="radio" className="input" defaultChecked />
        {" "}
        <input name="radio" type="radio" className="input" />
        {" "}
        <input name="radio" type="radio" className="input" />
      </div>
    </div>
  )
}
