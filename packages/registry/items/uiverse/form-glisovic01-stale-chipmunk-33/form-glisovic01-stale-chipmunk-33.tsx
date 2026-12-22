export interface FormGlisovic01StaleChipmunk33Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormGlisovic01StaleChipmunk33({ text = "Sign up!", className }: FormGlisovic01StaleChipmunk33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-glisovic01-stale-chipmunk-33 " + className : "puzel-uiverse-form-glisovic01-stale-chipmunk-33"}
      style={{ display: "contents" }}
    >
      <div className="login-box">
        <p>Login</p>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="user-box"><input required name="" type="text" /> <label>Email</label></div>
          <div className="user-box">
            <input required name="" type="password" />
            {" "}
            <label>Password</label>
          </div>
          <a href="#"><span /> <span /> <span /> <span /> Submit</a>
        </form>
        <p>Don't have an account? <a href="" className="a2">{text}</a></p>
      </div>
    </div>
  )
}
