export interface InputDenswastakenStupidJellyfish26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputDenswastakenStupidJellyfish26({ text = "ADD", className }: InputDenswastakenStupidJellyfish26Props) {
  return (
    <div
      className={className ? "tgh-uiverse-input-denswastaken-stupid-jellyfish-26 " + className : "tgh-uiverse-input-denswastaken-stupid-jellyfish-26"}
      style={{ display: "contents" }}
    >
      <div className="input-group">
        <input placeholder="Enter new item here" type="text" id="input-field" />
        {" "}
        <button className="submit-button"><span>{text}</span></button>
      </div>
    </div>
  )
}
