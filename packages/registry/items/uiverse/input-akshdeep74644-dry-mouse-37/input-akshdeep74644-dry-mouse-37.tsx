export interface InputAkshdeep74644DryMouse37Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputAkshdeep74644DryMouse37({ text = "Full Name", className }: InputAkshdeep74644DryMouse37Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-akshdeep74644-dry-mouse-37 " + className : "puzel-uiverse-input-akshdeep74644-dry-mouse-37"}
      style={{ display: "contents" }}
    >
      <section>
        <div className="input-group">
          <input className="input" autoComplete="off" name="text" type="text" required />
          {" "}
          <label className="user-label">{text}</label>
        </div>
      </section>
    </div>
  )
}
