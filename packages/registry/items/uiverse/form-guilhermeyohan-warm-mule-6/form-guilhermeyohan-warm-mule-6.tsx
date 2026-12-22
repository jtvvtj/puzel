export interface FormGuilhermeyohanWarmMule6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormGuilhermeyohanWarmMule6({ text = "SEND", className }: FormGuilhermeyohanWarmMule6Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-guilhermeyohan-warm-mule-6 " + className : "puzel-uiverse-form-guilhermeyohan-warm-mule-6"}
      style={{ display: "contents" }}
    >
      <div className="login-box">
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="user-box"><input type="text" name="" required /> <label>Username</label></div>
          <div className="user-box">
            <input type="password" name="" required />
            {" "}
            <label>Password</label>
          </div>
          <center><a href="#">{text} <span /></a></center>
        </form>
      </div>
    </div>
  )
}
