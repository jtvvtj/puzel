export interface InputMinka1902NeatBear54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputMinka1902NeatBear54({ text = "Input title", className }: InputMinka1902NeatBear54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-minka1902-neat-bear-54 " + className : "puzel-uiverse-input-minka1902-neat-bear-54"}
      style={{ display: "contents" }}
    >
      <div className="input-container">
        <input type="text" name="text" className="input" />
        {" "}
        <label className="label">{text}</label>
        <div className="top-line" />
        <div className="under-line" />
      </div>
    </div>
  )
}
