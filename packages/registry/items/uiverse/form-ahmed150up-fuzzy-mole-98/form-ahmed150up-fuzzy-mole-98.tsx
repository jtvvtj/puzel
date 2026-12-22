export interface FormAhmed150upFuzzyMole98Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAhmed150upFuzzyMole98({ text = "Username:", className }: FormAhmed150upFuzzyMole98Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-ahmed150up-fuzzy-mole-98 " + className : "puzel-uiverse-form-ahmed150up-fuzzy-mole-98"}
      style={{ display: "contents" }}
    >
      <div className="login-card">
        <div className="card-header"><div className="log">Login</div></div>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="form-group">
            <label htmlFor="username">{text}</label>
            {" "}
            <input required name="username" id="username" type="text" />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password:</label>
            {" "}
            <input required name="password" id="password" type="password" />
          </div>
          <div className="form-group"><input value="Login" type="submit" /></div>
        </form>
      </div>
    </div>
  )
}
