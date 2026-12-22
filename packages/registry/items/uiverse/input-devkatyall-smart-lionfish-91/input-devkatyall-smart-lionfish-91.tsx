export interface InputDevkatyallSmartLionfish91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputDevkatyallSmartLionfish91({ text = "Add", className }: InputDevkatyallSmartLionfish91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-devkatyall-smart-lionfish-91 " + className : "puzel-uiverse-input-devkatyall-smart-lionfish-91"}
      style={{ display: "contents" }}
    >
      <div className="input">
        <input className="to-do-input" placeholder="Your Tasks Go Here..." name="text" type="text" />
        <div className="todo-line" />
      </div>
      <button className="input button">{text}</button>
    </div>
  )
}
