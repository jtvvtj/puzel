export interface InputElijahgummerShortBaboon22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputElijahgummerShortBaboon22({ text = "Enter your email", className }: InputElijahgummerShortBaboon22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-elijahgummer-short-baboon-22 " + className : "puzel-uiverse-input-elijahgummer-short-baboon-22"}
      style={{ display: "contents" }}
    >
      <div className="input-field">
        <input required name="text" type="text" />
        {" "}
        <label>{text}</label>
      </div>
    </div>
  )
}
