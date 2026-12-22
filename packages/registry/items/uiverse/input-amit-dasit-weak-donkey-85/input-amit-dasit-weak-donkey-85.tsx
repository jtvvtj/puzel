export interface InputAmitDasitWeakDonkey85Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputAmitDasitWeakDonkey85({ text = "Username", className }: InputAmitDasitWeakDonkey85Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-amit-dasit-weak-donkey-85 " + className : "puzel-uiverse-input-amit-dasit-weak-donkey-85"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <input required type="text" name="text" className="input" />
        {" "}
        <label className="label">{text}</label>
      </div>
    </div>
  )
}
