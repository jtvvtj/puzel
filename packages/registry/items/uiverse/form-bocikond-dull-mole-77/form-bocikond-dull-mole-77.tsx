export interface FormBocikondDullMole77Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormBocikondDullMole77({ text = "Forgot password?", className }: FormBocikondDullMole77Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-bocikond-dull-mole-77 " + className : "puzel-uiverse-form-bocikond-dull-mole-77"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span className="input-span">
          <label htmlFor="email" className="label">Email</label>
          {" "}
          <input type="email" name="email" id="email" />
        </span>
        {" "}
        <span className="input-span">
          <label htmlFor="password" className="label">Password</label>
          {" "}
          <input type="password" name="password" id="password" />
        </span>
        {" "}
        <span className="span"><a href="#">{text}</a></span>
        {" "}
        <input className="submit" type="submit" value="Log in" />
        {" "}
        <span className="span">Don't have an account? <a href="#">Sign up</a></span>
      </form>
    </div>
  )
}
