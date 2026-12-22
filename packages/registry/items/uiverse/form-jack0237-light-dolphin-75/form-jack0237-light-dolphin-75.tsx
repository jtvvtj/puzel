export interface FormJack0237LightDolphin75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormJack0237LightDolphin75({ text = "SUBMIT", className }: FormJack0237LightDolphin75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-jack0237-light-dolphin-75 " + className : "puzel-uiverse-form-jack0237-light-dolphin-75"}
      style={{ display: "contents" }}
    >
      <div className="form-container">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <span className="heading">Registration Form</span>
          <div className="form-group">
            <input className="form-input" required type="email" />
            {" "}
            <label>Email</label>
          </div>
          <div className="form-group">
            <input className="form-input" required type="password" />
            {" "}
            <label>Password</label>
          </div>
          <button>{text}</button>
        </form>
      </div>
    </div>
  )
}
