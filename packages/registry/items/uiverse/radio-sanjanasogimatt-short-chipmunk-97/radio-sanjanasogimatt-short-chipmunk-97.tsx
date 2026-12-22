export interface RadioSanjanasogimattShortChipmunk97Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioSanjanasogimattShortChipmunk97({ text = "STANDARD", className }: RadioSanjanasogimattShortChipmunk97Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-sanjanasogimatt-short-chipmunk-97 " + className : "puzel-uiverse-radio-sanjanasogimatt-short-chipmunk-97"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <input value="value-1" name="value-radio" id="value-1" type="radio" />
        {" "}
        <label htmlFor="value-1" className="label">BASIC</label>
        {" "}
        <input value="value-2" name="value-radio" id="value-2" type="radio" />
        {" "}
        <label htmlFor="value-2" className="label">{text}</label>
        {" "}
        <input value="value-3" name="value-radio" id="value-3" type="radio" />
        {" "}
        <label htmlFor="value-3" className="label">PREMIUM</label>
      </div>
    </div>
  )
}
