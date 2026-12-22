export interface FormKhelversHotPanther2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormKhelversHotPanther2({ text = "Login", className }: FormKhelversHotPanther2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-khelvers-hot-panther-2 " + className : "puzel-uiverse-form-khelvers-hot-panther-2"}
      style={{ display: "contents" }}
    >
      <div className="login-container">
        <div className="login-header"><div>Login</div></div>
        <input type="text" className="login-input" placeholder="Username" id="username" />
        {" "}
        <input
          type="password"
          className="login-input"
          placeholder="Password (Min-8, Max-15)"
          id="password"
          maxLength={15}
          minLength={8}
        />
        {" "}
        <button className="login-button" id="login-button">{text}</button>
      </div>
    </div>
  )
}
