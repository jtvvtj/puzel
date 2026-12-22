export interface RadioWerlynrodriguezFuzzyYak55Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioWerlynrodriguezFuzzyYak55({ text = "Cyber Punk", className }: RadioWerlynrodriguezFuzzyYak55Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-werlynrodriguez-fuzzy-yak-55 " + className : "puzel-uiverse-radio-werlynrodriguez-fuzzy-yak-55"}
      style={{ display: "contents" }}
    >
      <div className="radio">
        <label>
          <input defaultChecked value="1" name="radio" type="radio" />
          {" "}
          <span>{text}</span>
          <div className="rotor"><span /> <span /> <span /></div>
        </label>
        {" "}
        <label>
          <input value="2" name="radio" type="radio" />
          {" "}
          <span>Solar Punk</span>
          <div className="rotor"><span /> <span /> <span /></div>
        </label>
        {" "}
        <label>
          <input value="3" name="radio" type="radio" />
          {" "}
          <span>Steam Punk</span>
          <div className="rotor"><span /> <span /> <span /></div>
        </label>
      </div>
    </div>
  )
}
