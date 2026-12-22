export interface InputGuilhermeyohanHotTermite89Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputGuilhermeyohanHotTermite89({ text = "Click Here", className }: InputGuilhermeyohanHotTermite89Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-guilhermeyohan-hot-termite-89 " + className : "puzel-uiverse-input-guilhermeyohan-hot-termite-89"}
      style={{ display: "contents" }}
    >
      <div className="input-form">
        <input className="input" name="text" type="text" required />
        {" "}
        <label className="textUser">{text}</label>
      </div>
    </div>
  )
}
