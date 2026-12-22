export interface InputMrhyddennFluffyBird66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputMrhyddennFluffyBird66({ text = "Name", className }: InputMrhyddennFluffyBird66Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-mrhyddenn-fluffy-bird-66 " + className : "puzel-uiverse-input-mrhyddenn-fluffy-bird-66"}
      style={{ display: "contents" }}
    >
      <div className="form__group field">
        <input type="input" className="form__field" placeholder="Name" required />
        {" "}
        <label htmlFor="name" className="form__label">{text}</label>
      </div>
    </div>
  )
}
