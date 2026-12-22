export interface RadioShadowfax29NastyOctopus47Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioShadowfax29NastyOctopus47({ text = "EARTH", className }: RadioShadowfax29NastyOctopus47Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-shadowfax29-nasty-octopus-47 " + className : "puzel-uiverse-radio-shadowfax29-nasty-octopus-47"}
      style={{ display: "contents" }}
    >
      <div className="radio-inputs">
        <div className="radio1" id="one">
          <input type="radio" name="radio" />
          <div className="obj1" />
          <span className="name">{text}</span>
        </div>
        <div className="radio2" id="two">
          <input type="radio" name="radio" />
          <div className="obj2" />
          <span className="name">MARS</span>
        </div>
        <div className="radio3" id="three">
          <input type="radio" name="radio" />
          <div className="obj3" />
          <span className="name">MOON</span>
        </div>
      </div>
    </div>
  )
}
