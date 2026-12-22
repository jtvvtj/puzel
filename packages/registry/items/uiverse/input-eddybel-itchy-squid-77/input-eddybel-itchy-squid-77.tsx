export interface InputEddybelItchySquid77Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputEddybelItchySquid77({ text = "Username", className }: InputEddybelItchySquid77Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-eddybel-itchy-squid-77 " + className : "puzel-uiverse-input-eddybel-itchy-squid-77"}
      style={{ display: "contents" }}
    >
      <div className="input__container">
        <label className="input__label">{text}</label>
        {" "}
        <input placeholder="Enter your username" className="input" name="text" type="text" />
        <p className="input__description">What do you want to call yourself?</p>
      </div>
    </div>
  )
}
