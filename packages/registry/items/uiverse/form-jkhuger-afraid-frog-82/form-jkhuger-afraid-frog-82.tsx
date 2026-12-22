export interface FormJkhugerAfraidFrog82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormJkhugerAfraidFrog82({ text = "Enter", className }: FormJkhugerAfraidFrog82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-jkhuger-afraid-frog-82 " + className : "puzel-uiverse-form-jkhuger-afraid-frog-82"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="card">
          <a className="singup">Sign Up</a>
          <div className="inputBox1">
            <input type="text" required />
            {" "}
            <span className="user">Email</span>
          </div>
          <div className="inputBox"><input type="text" required /> <span>Username</span></div>
          <div className="inputBox"><input type="password" required /> <span>Password</span></div>
          <button className="enter">{text}</button>
        </div>
      </div>
    </div>
  )
}
