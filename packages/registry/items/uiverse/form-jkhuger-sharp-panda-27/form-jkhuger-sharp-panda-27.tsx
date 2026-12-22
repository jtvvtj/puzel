export interface FormJkhugerSharpPanda27Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormJkhugerSharpPanda27({ text = "Enter", className }: FormJkhugerSharpPanda27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-jkhuger-sharp-panda-27 " + className : "puzel-uiverse-form-jkhuger-sharp-panda-27"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="card">
          <a className="login">Log in</a>
          <div className="inputBox">
            <input type="text" required />
            {" "}
            <span className="user">Username</span>
          </div>
          <div className="inputBox"><input type="password" required /> <span>Password</span></div>
          <button className="enter">{text}</button>
        </div>
      </div>
    </div>
  )
}
