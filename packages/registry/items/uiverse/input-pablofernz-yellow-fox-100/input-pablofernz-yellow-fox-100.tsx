export interface InputPablofernzYellowFox100Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputPablofernzYellowFox100({ text = "Email", className }: InputPablofernzYellowFox100Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-pablofernz-yellow-fox-100 " + className : "puzel-uiverse-input-pablofernz-yellow-fox-100"}
      style={{ display: "contents" }}
    >
      <div className="formContainer">
        <input placeholder="example@email.com" type="text" />
        {" "}
        <label>{text}</label>
      </div>
    </div>
  )
}
