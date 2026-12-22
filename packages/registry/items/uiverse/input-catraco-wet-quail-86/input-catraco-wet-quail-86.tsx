export interface InputCatracoWetQuail86Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputCatracoWetQuail86({ text = "Title", className }: InputCatracoWetQuail86Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-catraco-wet-quail-86 " + className : "puzel-uiverse-input-catraco-wet-quail-86"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="title">{text}</div>
        <input className="input" name="text" type="text" />
      </div>
    </div>
  )
}
