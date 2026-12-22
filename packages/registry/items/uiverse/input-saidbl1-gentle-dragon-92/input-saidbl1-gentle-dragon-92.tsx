export interface InputSaidbl1GentleDragon92Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputSaidbl1GentleDragon92({ text = "First name", className }: InputSaidbl1GentleDragon92Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-saidbl1-gentle-dragon-92 " + className : "puzel-uiverse-input-saidbl1-gentle-dragon-92"}
      style={{ display: "contents" }}
    >
      <div className="inputBox"><input required type="text" /> <span>{text}</span></div>
    </div>
  )
}
