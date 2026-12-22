export interface Input0xnihilismCalmBaboon55Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Input0xnihilismCalmBaboon55({ text = "SMOOTH BRUTALIST", className }: Input0xnihilismCalmBaboon55Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-0xnihilism-calm-baboon-55 " + className : "puzel-uiverse-input-0xnihilism-calm-baboon-55"}
      style={{ display: "contents" }}
    >
      <div className="brutalist-container">
        <input placeholder="TYPE HERE" className="brutalist-input smooth-type" type="text" />
        {" "}
        <label className="brutalist-label">{text}</label>
      </div>
    </div>
  )
}
